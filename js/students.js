// ============================================================
// STUDENTS - ADMIN CUSTOMER (v3.0 - To'lov Rejasi + Taymer + Qarzlar)
// ============================================================

let studentsData = [];
let teachersData = [];
let subjectsData = [];
let groupsData = [];
let totalUnpaidDebtCount = 0;
let debtOnlyFilter = false;
let lastAutoSyncedTargetsKey = '';
let isSilentSyncing = false;
let isStudentsLoading = false;
let studentsReloadQueued = false;

const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
const VALID_PAYMENT_TYPES = new Set(['daily', 'monthly_end', 'monthly_advance']);

const CANONICAL_DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
const DAY_ALIASES = {
    dushanba: 'Dushanba', dush: 'Dushanba', du: 'Dushanba', monday: 'Dushanba', mon: 'Dushanba', 'понедельник': 'Dushanba', '1': 'Dushanba',
    seshanba: 'Seshanba', sesh: 'Seshanba', se: 'Seshanba', tuesday: 'Seshanba', tue: 'Seshanba', 'вторник': 'Seshanba', '2': 'Seshanba',
    chorshanba: 'Chorshanba', chor: 'Chorshanba', ch: 'Chorshanba', wednesday: 'Chorshanba', wed: 'Chorshanba', 'среда': 'Chorshanba', '3': 'Chorshanba',
    payshanba: 'Payshanba', pay: 'Payshanba', pa: 'Payshanba', thursday: 'Payshanba', thu: 'Payshanba', 'четверг': 'Payshanba', '4': 'Payshanba',
    juma: 'Juma', jum: 'Juma', ju: 'Juma', friday: 'Juma', fri: 'Juma', 'пятница': 'Juma', '5': 'Juma',
    shanba: 'Shanba', shan: 'Shanba', sh: 'Shanba', saturday: 'Shanba', sat: 'Shanba', 'суббота': 'Shanba', '6': 'Shanba',
    yakshanba: 'Yakshanba', yak: 'Yakshanba', ya: 'Yakshanba', sunday: 'Yakshanba', sun: 'Yakshanba', 'воскресенье': 'Yakshanba', '0': 'Yakshanba', '7': 'Yakshanba'
};

function normalizeDayName(val) {
    if (val === undefined || val === null) return '';
    const low = String(val).trim().toLowerCase();
    return DAY_ALIASES[low] || CANONICAL_DAYS.find(d => d.toLowerCase() === low) || '';
}

const SVG_ICONS = {
    user: '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    mail: '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
    phone: '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    teacher: '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>',
    calendar: '<svg class="svg-icon" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    star: '<svg class="svg-icon" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    money: '<svg class="svg-icon" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
    book: '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    eye: '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    edit: '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    trash: '<svg class="svg-icon" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    comment: '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    key: '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',
    clock: '<svg class="svg-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'
};

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getStudentId(s) { return String(s?._id || s?.id || ''); }
function getTeacherId(t) { return String(t?._id || t?.id || ''); }
function getStudentFullName(s) { return s?.fullName || s?.fullname || ''; }
function getStudentEmail(s) {
    const val = s?.email;
    return val && String(val).trim() !== '' ? String(val).trim() : '';
}

function normalizeDateStr(val) {
    if (!val) return '';
    const str = String(val).trim();
    if (!str) return '';
    const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
    if (isoMatch) return isoMatch[1];
    const dmyMatch = str.match(/^(\d{2})[./](\d{2})[./](\d{4})$/);
    if (dmyMatch) return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    return '';
}

function getStudentBirthDate(s) {
    return normalizeDateStr(s?.birthDate ?? s?.birthdate ?? s?.birth_date);
}

function parseMoneyNumber(val) {
    if (val === undefined || val === null || val === '') return 0;
    if (typeof val === 'number') return isNaN(val) ? 0 : Math.max(0, val);
    const cleaned = String(val).replace(/[^\d.-]/g, '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : Math.max(0, num);
}

function normalizeStudentPaymentType(val) {
    const s = String(val || '').trim();
    return VALID_PAYMENT_TYPES.has(s) ? s : 'monthly_end';
}

function getStudentPaymentAmount(s) {
    const explicit = parseMoneyNumber(s?.paymentAmount ?? s?.paymentamount);
    if (explicit > 0) return explicit;
    return parseMoneyNumber(s?.monthlyPayment ?? s?.monthlypayment ?? s?.monthly_payment ?? s?.monthlyFee);
}

function formatPaymentTypeText(type) {
    if (typeof Utils !== 'undefined' && typeof Utils.formatPaymentTypeLabel === 'function') {
        return Utils.formatPaymentTypeLabel(type, 'student');
    }
    if (type === 'daily') return 'Kunlik to\'laydi';
    if (type === 'monthly_advance') return 'Oylik (oldindan / oy boshida)';
    return 'Oylik (oy oxirida)';
}

function getPaymentRuleHint(type) {
    if (type === 'daily') {
        return 'Kunlik: belgilangan sana va vaqtdan 24 soat o\'tgach birinchi qarz yoziladi, keyin har 24 soatda yangilanadi.';
    }
    if (type === 'monthly_advance') {
        return 'Oylik (oldindan): belgilangan sana va vaqt kelishi bilan birinchi oylik darhol qarz bo\'ladi, keyingisi har oyda o\'sha kun va soatda.';
    }
    return 'Oylik (oy oxirida): belgilangan sana va vaqtdan 1 oy o\'tgach birinchi qarz yoziladi, keyin har oyda o\'sha kun va soatda.';
}

function toTashkentInputValue(val) {
    if (typeof Utils !== 'undefined' && typeof Utils.toTashkentDateTimeInputValue === 'function') {
        return Utils.toTashkentDateTimeInputValue(val);
    }
    if (!val) return '';
    const d = new Date(val);
    if (isNaN(d.getTime())) return '';
    const t = new Date(d.getTime() + TASHKENT_OFFSET_MS);
    const pad = (n) => String(n).padStart(2, '0');
    return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}T${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:${pad(t.getUTCSeconds())}`;
}

function tashkentInputToIso(inputVal) {
    if (typeof Utils !== 'undefined' && typeof Utils.tashkentInputToIso === 'function') {
        return Utils.tashkentInputToIso(inputVal);
    }
    if (!inputVal) return null;
    const str = String(inputVal).trim();
    if (!str) return null;
    const match = str.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (!match) {
        const d = new Date(str);
        return isNaN(d.getTime()) ? null : d.toISOString();
    }
    const y = parseInt(match[1], 10);
    const m = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    const hh = parseInt(match[4], 10);
    const mm = parseInt(match[5], 10);
    const ss = parseInt(match[6] || '0', 10);
    const utcMs = Date.UTC(y, m, day, hh, mm, ss) - TASHKENT_OFFSET_MS;
    return new Date(utcMs).toISOString();
}

function getStudentAvatarHtml(student) {
    const name = getStudentFullName(student) || 'A';
    const initial = name.charAt(0).toUpperCase();
    if (student.avatar) {
        if (student.avatar.match(/\.(mp4|webm|mov|m4v)(\?|#|$)/i)) {
            return `<video src="${escapeHtml(student.avatar)}" autoplay loop muted playsinline class="list-avatar" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid var(--border-color);flex-shrink:0;"></video>`;
        }
        return `<img src="${escapeHtml(student.avatar)}" class="list-avatar" alt="${escapeHtml(name)}" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline-flex';" /><span class="list-avatar-initials" style="display:none;">${escapeHtml(initial)}</span>`;
    }
    return `<span class="list-avatar-initials">${escapeHtml(initial)}</span>`;
}

function getInitials(name) {
    if (!name) return 'A';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name[0].toUpperCase();
}

function formatMoney(amount) {
    return parseMoneyNumber(amount).toLocaleString('uz-UZ') + ' so\'m';
}

function formatMoneyScrollable(amount) {
    return formatMoney(amount);
}

function calculateAge(birthDate) {
    const normalized = normalizeDateStr(birthDate);
    if (!normalized) return '—';
    try {
        const [y, m, d] = normalized.split('-').map(Number);
        if (!y || !m || !d) return '—';
        const today = new Date();
        let age = today.getFullYear() - y;
        const monthDiff = (today.getMonth() + 1) - m;
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) age--;
        if (age < 0 || age > 120) return '—';
        return age;
    } catch (error) {
        return '—';
    }
}

function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    const parts = String(timeStr).trim().split(':');
    if (parts.length >= 2) return (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0);
    return 0;
}

function minutesToTime(totalMinutes) {
    if (totalMinutes <= 0) return '0:00';
    return Math.floor(totalMinutes / 60) + ':' + (totalMinutes % 60).toString().padStart(2, '0');
}

function calculateTotalHours(lessons) {
    if (!lessons || lessons.length === 0) return '0:00';
    let totalMinutes = 0;
    lessons.forEach(lesson => {
        const st = lesson.startTime || lesson.starttime || lesson.start_time;
        const et = lesson.endTime || lesson.endtime || lesson.end_time;
        if (st && et) {
            const startMin = timeToMinutes(st);
            const endMin = timeToMinutes(et);
            if (endMin > startMin) totalMinutes += (endMin - startMin);
        }
    });
    return minutesToTime(totalMinutes);
}

function normalizeTimeValue(val, fallback) {
    if (!val) return fallback;
    const m = String(val).trim().match(/^(\d{1,2}):(\d{2})/);
    if (!m) return fallback;
    return `${m[1].padStart(2, '0')}:${m[2]}`;
}

function buildGroupSelectOptions(currentValue = '') {
    const current = String(currentValue || '').trim();
    const seen = new Set();
    let html = '';

    const activeGroups = (groupsData || []).filter(g => (g.status || 'active') === 'active');
    if (activeGroups.length > 0) {
        html += `<option value="">Guruh tanlang...</option>`;
        activeGroups.forEach(g => {
            const name = String(g.name || '').trim();
            if (!name || seen.has(name)) return;
            seen.add(name);
            const selected = current === name ? 'selected' : '';
            html += `<option value="${escapeHtml(name)}" ${selected}>${escapeHtml(name)}</option>`;
        });
        if (current && !seen.has(current)) {
            html += `<option value="${escapeHtml(current)}" selected>${escapeHtml(current)}</option>`;
        }
        return html;
    }

    if (current) {
        return `<option value="">Guruh tanlang...</option><option value="${escapeHtml(current)}" selected>${escapeHtml(current)}</option>`;
    }
    return `<option value="">Guruhlar mavjud emas</option>`;
}

function updateStudentsCornerBadge(count) {
    totalUnpaidDebtCount = Math.max(0, Number(count) || 0);
    const badge = document.getElementById('studentsDebtCornerBadge');
    const countEl = document.getElementById('studentsDebtCornerCount');
    if (!badge || !countEl) return;

    countEl.textContent = String(totalUnpaidDebtCount);
    if (totalUnpaidDebtCount > 0) {
        badge.classList.add('visible');
    } else {
        badge.classList.remove('visible');
        if (debtOnlyFilter) {
            debtOnlyFilter = false;
            badge.classList.remove('active-filter');
        }
    }
}

// ⭐ Taymer tugagan bo'lsa, server qarz yozmagan bo'lsa ham "qarz" ko'rsatiladi
function withOverdueDebt(student) {
    const due = Date.parse(student.nextPaymentDate || student.nextpaymentdate || '');
    const amount = parseMoneyNumber(getStudentPaymentAmount(student));
    if ((student.status || 'active') === 'active' && amount > 0 && due <= Date.now()
        && !(Number(student.unpaidDebtCount) > 0)) {
        return { ...student, unpaidDebtCount: 1, unpaidDebtAmount: amount };
    }
    return student;
}

function refreshCornerBadge(serverTotal) {
    const summed = studentsData.reduce((sum, s) => sum + (Number(s.unpaidDebtCount) || 0), 0);
    updateStudentsCornerBadge(Math.max(Number(serverTotal) || 0, summed));
}

function computeDueTargetsKey() {
    const nowMs = Date.now();
    const dueIds = [];
    (studentsData || []).forEach(s => {
        if ((s.status || 'active') !== 'active') return;
        const target = s.nextPaymentDate || s.nextpaymentdate;
        if (!target) return;
        const ms = new Date(target).getTime();
        if (!isNaN(ms) && ms <= nowMs) {
            dueIds.push(`${getStudentId(s)}:${target}`);
        }
    });
    return dueIds.sort().join('|');
}

async function handleDueCountdownTick() {
    if (isSilentSyncing) return;
    const dueKey = computeDueTargetsKey();
    if (!dueKey || dueKey === lastAutoSyncedTargetsKey) return;
    lastAutoSyncedTargetsKey = dueKey;
    // Avval ekranda darhol qarz ko'rsatamiz, keyin serverdan yangilaymiz
    studentsData = studentsData.map(withOverdueDebt);
    refreshCornerBadge(totalUnpaidDebtCount);
    filterStudents();
    await silentReloadStudents();
}

async function silentReloadStudents() {
    if (isSilentSyncing || isStudentsLoading) return;
    isSilentSyncing = true;
    const _seq = (silentReloadStudents._seq = (silentReloadStudents._seq || 0) + 1);
    const _mutationAtStart = window._studentsMutationAt || 0;
    try {
        const res = await API.getStudents();
        // So'rov davomida tahrir/qo'shish bo'lgan bo'lsa, eski snapshotni yozmaymiz
        if (_seq !== silentReloadStudents._seq || (window._studentsMutationAt || 0) !== _mutationAtStart) return;
        if (res && res.success) {
            const lessonsMap = {};
            (studentsData || []).forEach(s => {
                lessonsMap[getStudentId(s)] = s.lessons || [];
            });

            if (res.debtSyncError) console.warn('Qarz hisoblash xatosi:', res.debtSyncError);
            studentsData = (res.data || []).map(s => withOverdueDebt({
                ...s,
                lessons: lessonsMap[getStudentId(s)] || s.lessons || []
            }));
            refreshCornerBadge(res.totalUnpaidDebtCount);
            filterStudents();
        }
    } catch (err) {
        console.warn('Qarzlarni avtomatik yangilashda xato:', err);
    } finally {
        isSilentSyncing = false;
    }
}

// ═══════════════════════════════════════════════════════════
// SKELETON LOADING + MODAL VA INPUT CSS FIX
// ═══════════════════════════════════════════════════════════
function injectStudentSkeletonStyles() {
    if (typeof Utils !== 'undefined' && typeof Utils.injectDebtStyles === 'function') {
        Utils.injectDebtStyles();
    }
    if (document.getElementById('studentSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'studentSkeletonStyles';
    style.textContent = `
        /* students.html dagi boshlang'ich skeleton bilan bir xil: real
           toolbar/thead joyida, skeleton faqat tbody ichida */
        .skeleton-box { background: var(--bg-hover, #2c2c2e); border-radius: 8px; position: relative; overflow: hidden; flex-shrink: 0; }
        .skeleton-box::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent); transform: translateX(-100%); animation: shimmerStudent 1.5s infinite; }
        [data-theme="light"] .skeleton-box::after { background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent); }
        @keyframes shimmerStudent { 100% { transform: translateX(100%); } }
        .skeleton-line { height: 12px; border-radius: 6px; }
        .skeleton-circle { border-radius: 50%; }
        .skeleton-row { pointer-events: none; }
        .skeleton-name { display: flex; align-items: center; gap: 12px; }
        .skeleton-amount { display: flex; flex-direction: column; gap: 9px; }
        .skeleton-actions { display: flex; gap: 6px; align-items: center; }

        .modal.show {
            position: fixed !important; inset: 0 !important;
            width: 100vw !important; height: 100vh !important;
            padding: 16px !important; box-sizing: border-box !important;
            display: flex !important; align-items: center !important; justify-content: center !important;
            overflow: hidden !important;
        }
        .modal-content.student-modal-content {
            max-width: 720px; width: 100%; max-height: 90vh; padding: 0 !important;
            display: flex !important; flex-direction: column !important; overflow: hidden !important;
        }
        .student-modal-content > .modal-header {
            padding: 16px 22px; border-bottom: 1px solid var(--border-color);
            margin-bottom: 0 !important; flex-shrink: 0;
            display: flex; align-items: center; justify-content: space-between;
            background: var(--bg-card);
        }
        .student-modal-form {
            display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden;
        }
        .student-modal-form .modal-body {
            padding: 18px 22px; overflow-y: auto; flex: 1; min-height: 0;
        }
        .student-modal-form > .modal-footer {
            padding: 14px 22px; border-top: 1px solid var(--border-color);
            margin-top: 0 !important; flex-shrink: 0; background: var(--bg-card);
        }
        .modal-content input[type="date"],
        .modal-content input[type="datetime-local"] {
            position: relative !important; display: block !important;
            width: 100% !important; box-sizing: border-box !important;
        }
        .modal-content input[type="date"]::-webkit-calendar-picker-indicator,
        .modal-content input[type="datetime-local"]::-webkit-calendar-picker-indicator {
            position: static !important; cursor: pointer; margin-left: 4px; opacity: 0.75;
        }
        [data-theme="dark"] .modal-content input[type="date"]::-webkit-calendar-picker-indicator {
            filter: invert(1);
        }
        .student-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .lesson-group-badge {
            font-size: 0.68rem; padding: 2px 8px; border-radius: 6px;
            background: rgba(0, 122, 255, 0.14); color: #007aff;
            font-weight: 600; white-space: nowrap;
        }
        .schedule-summary-pill {
            font-size: 0.72rem; padding: 2px 10px; border-radius: 12px;
            background: rgba(0, 122, 255, 0.14); color: #007aff;
            font-weight: 600; margin-left: 6px;
        }
        @media (max-width: 640px) {
            .student-form-grid { grid-template-columns: 1fr; }
            .student-modal-content > .modal-header,
            .student-modal-form .modal-body,
            .student-modal-form > .modal-footer { padding-left: 16px; padding-right: 16px; }
        }
    `;
    document.head.appendChild(style);
}

function showStudentSkeleton() {
    injectStudentSkeletonStyles();
    const tbody = document.getElementById('studentsBody');
    if (!tbody) return;
    // 13 ustun = thead dagi 13 ustun; o'lchamlar real qatorniki
    // (avatar 36px, to'lov katagi 2 qator, amallar 3x32x28).
    const row = `
        <tr class="skeleton-row" aria-hidden="true">
            <td><div class="skeleton-box skeleton-line" style="width:14px;"></div></td>
            <td><div class="skeleton-name"><div class="skeleton-box skeleton-circle" style="width:36px;height:36px;"></div><div class="skeleton-box skeleton-line" style="width:128px;height:14px;"></div></div></td>
            <td><div class="skeleton-box skeleton-line" style="width:150px;"></div></td>
            <td><div class="skeleton-box skeleton-line" style="width:110px;"></div></td>
            <td><div class="skeleton-box skeleton-line" style="width:110px;"></div></td>
            <td><div class="skeleton-box" style="width:64px;height:24px;border-radius:12px;"></div></td>
            <td><div class="skeleton-box skeleton-line" style="width:54px;"></div></td>
            <td><div class="skeleton-amount"><div class="skeleton-box skeleton-line" style="width:104px;height:18px;"></div><div class="skeleton-box skeleton-line" style="width:76px;height:16px;"></div></div></td>
            <td><div class="skeleton-box skeleton-line" style="width:150px;"></div></td>
            <td><div class="skeleton-box" style="width:104px;height:26px;border-radius:8px;"></div></td>
            <td><div class="skeleton-box" style="width:84px;height:24px;border-radius:12px;"></div></td>
            <td><div class="skeleton-box" style="width:72px;height:26px;border-radius:20px;"></div></td>
            <td><div class="skeleton-actions"><div class="skeleton-box" style="width:32px;height:28px;"></div><div class="skeleton-box" style="width:32px;height:28px;"></div><div class="skeleton-box" style="width:32px;height:28px;"></div></div></td>
        </tr>`;
    tbody.innerHTML = row.repeat(4);
}

function hideStudentSkeleton() {
    // Qatorlarni renderStudents/filterStudents darhol (sinxron) almashtiradi;
    // alohida tozalash jadvalni bir lahza bo'shatib qo'yardi.
}

function showGlassToast(message) {
    const existing = document.querySelector('.glass-toast');
    if (existing) existing.remove();
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    const toast = document.createElement('div');
    toast.className = 'glass-toast';
    toast.style.cssText = `
        position: fixed; top: 85px; left: 50%; transform: translateX(-50%) translateY(-20px);
        z-index: 100000; padding: 12px 24px;
        background: ${isDark ? 'rgba(30, 30, 35, 0.6)' : 'rgba(255, 255, 255, 0.6)'};
        backdrop-filter: blur(16px) saturate(180%); -webkit-backdrop-filter: blur(16px) saturate(180%);
        border: 1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.4)'};
        border-radius: 30px; box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.15);
        color: var(--text-primary); font-family: 'Inter', sans-serif;
        font-size: 0.9rem; font-weight: 600; display: flex; align-items: center; gap: 10px;
        opacity: 0; transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    `;
    toast.innerHTML = `<i class="fas fa-check-circle" style="color: #34c759; font-size: 1.2rem;"></i><span>${escapeHtml(message)}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => { toast.style.opacity = '1'; toast.style.transform = 'translateX(-50%) translateY(0)'; }, 50);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(-20px)';
        setTimeout(() => toast.remove(), 400);
    }, 3000);
}

function openImageCropper(file, callback) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const cropperModal = document.createElement('div');
        cropperModal.className = 'modal show';
        cropperModal.style.zIndex = '99999';
        cropperModal.innerHTML = `
            <div class="modal-content" style="max-width: 500px; padding: 20px;">
                <div class="modal-header">
                    <h3><i class="fas fa-crop-alt"></i> Rasmni moslashtirish</h3>
                    <button type="button" class="modal-close" id="closeCropper">×</button>
                </div>
                <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 12px;">
                    Rasmni sudrab yoki pastdagi slayder orqali kattalashtirib, <b>doira ichidagi</b> qismini tanlang.
                </p>
                <div style="background: #000; border-radius: 8px; overflow: hidden; margin-bottom: 16px; height: 350px; display: flex; align-items: center; justify-content: center;">
                    <img id="imageToCrop" src="${e.target.result}" style="max-width: 100%; max-height: 100%; display: block;" />
                </div>
                <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px; padding: 0 10px;">
                    <i class="fas fa-search-minus" style="color: var(--text-muted);"></i>
                    <input type="range" id="zoomSlider" min="0.1" max="3" step="0.01" value="1"
                           style="flex: 1; accent-color: var(--text-primary); cursor: pointer;" />
                    <i class="fas fa-search-plus" style="color: var(--text-muted);"></i>
                </div>
                <div class="modal-footer" style="display: flex; gap: 10px; justify-content: flex-end; border-top: none;">
                    <button type="button" class="btn-secondary" id="cancelCrop" style="width: auto; padding: 8px 20px;">Bekor qilish</button>
                    <button type="button" class="btn-primary" id="saveCrop" style="width: auto; padding: 8px 20px;"><i class="fas fa-check"></i> Tasdiqlash</button>
                </div>
            </div>
        `;
        document.body.appendChild(cropperModal);

        const image = document.getElementById('imageToCrop');
        const cropper = new Cropper(image, {
            aspectRatio: 1, viewMode: 1, dragMode: 'move', autoCropArea: 0.8,
            restore: false, guides: false, center: false, highlight: false,
            cropBoxMovable: false, cropBoxResizable: false,
            toggleDragModeOnDblclick: false, background: false,
            ready() {
                const zoomSlider = document.getElementById('zoomSlider');
                if (zoomSlider) zoomSlider.value = cropper.imageData.ratio;
            },
            zoom(event) {
                const zoomSlider = document.getElementById('zoomSlider');
                if (zoomSlider) zoomSlider.value = event.detail.ratio;
            }
        });

        document.getElementById('zoomSlider').addEventListener('input', (ev) => {
            cropper.zoomTo(parseFloat(ev.target.value));
        });

        const closeModal = () => { cropper.destroy(); cropperModal.remove(); };
        document.getElementById('closeCropper').addEventListener('click', closeModal);
        document.getElementById('cancelCrop').addEventListener('click', closeModal);
        document.getElementById('saveCrop').addEventListener('click', () => {
            const canvas = cropper.getCroppedCanvas({ width: 400, height: 400 });
            canvas.toBlob((blob) => {
                const croppedFile = new File([blob], file.name, { type: 'image/jpeg' });
                closeModal();
                callback(croppedFile);
            }, 'image/jpeg', 0.9);
        });
    };
    reader.readAsDataURL(file);
}

// ═══════════════════════════════════════════════════════════
// SAHIFA YUKLANGANDA
// ═══════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    if (!token) { window.location.href = 'index.html'; return; }

    if (typeof Utils !== 'undefined' && typeof Utils.injectDebtStyles === 'function') {
        Utils.injectDebtStyles();
    }

    const user = Auth.getUser();
    if (user) {
        const nameEl = document.getElementById('userName');
        const initialEl = document.getElementById('userInitial');
        if (nameEl) nameEl.textContent = user.fullName || 'Admin';
        if (initialEl) initialEl.textContent = Auth.getUserInitial();
    }

    document.addEventListener('keydown', function(e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            const searchInput = document.getElementById('searchInput');
            if (searchInput) { searchInput.focus(); searchInput.select(); }
        }
        if (e.key === 'Escape') {
            const searchInput = document.getElementById('searchInput');
            if (searchInput && document.activeElement === searchInput) {
                searchInput.blur();
                return;
            }
            const openModals = document.querySelectorAll('.modal.show[data-student-modal="true"]');
            if (openModals.length > 0) {
                openModals[openModals.length - 1].remove();
            }
        }
    });

    showStudentSkeleton();
    await loadData();
    setupListeners();

    const params = new URLSearchParams(window.location.search);
    const editId = params.get('edit');
    if (editId) {
        window.history.replaceState({}, '', 'students.html');
        setTimeout(() => {
            if (typeof editStudent === 'function') editStudent(editId);
        }, 800);
    }
});

// ═══════════════════════════════════════════════════════════
// MA'LUMOTLARNI YUKLASH
// ═══════════════════════════════════════════════════════════
async function loadData(silent = false) {
    if (isStudentsLoading) {
        // Yuklash davom etayotganda (masalan, qo'shishdan keyin) so'rov
        // yo'qolmasin: tugagach yana yangilaymiz.
        studentsReloadQueued = true;
        return;
    }
    isStudentsLoading = true;
    try {
        const [teachersRes, subjectsRes, groupsRes, studentsRes] = await Promise.all([
            API.getTeachers().catch(() => ({ success: false })),
            API.getSubjects().catch(() => ({ success: false })),
            typeof API.getGroups === 'function' ? API.getGroups().catch(() => ({ success: false })) : Promise.resolve({ success: false }),
            API.getStudents().catch(() => ({ success: false }))
        ]);

        if (teachersRes && teachersRes.success) teachersData = teachersRes.data || [];
        if (subjectsRes && subjectsRes.success) subjectsData = subjectsRes.data || [];
        if (groupsRes && groupsRes.success) groupsData = groupsRes.data || [];

        if (studentsRes && studentsRes.success) {
            if (studentsRes.debtSyncError) console.warn('Qarz hisoblash xatosi:', studentsRes.debtSyncError);
            studentsData = (studentsRes.data || []).map(withOverdueDebt);
            refreshCornerBadge(studentsRes.totalUnpaidDebtCount);

            await loadStudentsLessons();
            hideStudentSkeleton();
            filterStudents();
            if (!silent) {
                setTimeout(() => showGlassToast('O\'quvchilar yuklandi'), 300);
            }
        } else {
            hideStudentSkeleton();
            updateStudentsCornerBadge(0);
            renderStudents([]);
            if (!silent) {
                showError((studentsRes && studentsRes.message) || 'Ma\'lumotlarni yuklashda xatolik!');
            }
        }
    } catch (error) {
        hideStudentSkeleton();
        console.error('❌ Ma\'lumotlarni yuklash xatosi:', error);
        if (!silent) showError('Tarmoq xatosi!');
        renderStudents([]);
    } finally {
        isStudentsLoading = false;
        if (studentsReloadQueued) {
            studentsReloadQueued = false;
            await loadData(true);
        }
    }
}

async function loadStudentsLessons() {
    const CONCURRENT_LIMIT = 10;
    for (let i = 0; i < studentsData.length; i += CONCURRENT_LIMIT) {
        const batch = studentsData.slice(i, i + CONCURRENT_LIMIT);
        await Promise.all(batch.map(async (student) => {
            try {
                const sid = getStudentId(student);
                const lessonsRes = await API.getStudentLessons({ studentId: sid });
                student.lessons = lessonsRes.success ? (lessonsRes.data || []) : [];
            } catch (err) {
                student.lessons = [];
            }
        }));
    }
}

// ═══════════════════════════════════════════════════════════
// RENDER — STUDENTLAR RO'YXATI
// ═══════════════════════════════════════════════════════════
function renderStudents(students) {
    const tbody = document.getElementById('studentsBody');
    if (!tbody) return;

    if (!students || students.length === 0) {
        tbody.innerHTML = `<tr><td colspan="13" class="text-center text-muted" data-i18n="no_data">Ma'lumot yo'q</td></tr>`;
        if (window.I18N && I18N.updateUI) I18N.updateUI();
        if (typeof Utils !== 'undefined' && typeof Utils.stopCountdownLoop === 'function') {
            Utils.stopCountdownLoop();
        }
        return;
    }

    tbody.innerHTML = students.map((student, index) => {
        const sid = getStudentId(student);
        const fullName = getStudentFullName(student) || 'Noma\'lum';
        const email = getStudentEmail(student);
        const birthDate = getStudentBirthDate(student);
        const lessons = student.lessons || [];
        const lessonCount = lessons.length;
        const weeklyHours = calculateTotalHours(lessons);
        const uniqueSubjects = new Set(lessons.map(l => l.subject).filter(Boolean));
        const subjectCount = uniqueSubjects.size;

        const paymentAmount = getStudentPaymentAmount(student);
        const paymentType = normalizeStudentPaymentType(student.paymentType || student.paymenttype);
        const paymentTypeLabel = formatPaymentTypeText(paymentType);
        const paymentFormatted = formatMoney(paymentAmount);
        const nextPaymentDate = student.nextPaymentDate || student.nextpaymentdate || '';
        const unpaidDebtCount = Number(student.unpaidDebtCount) || 0;
        const unpaidDebtAmount = Number(student.unpaidDebtAmount) || 0;
        const statusVal = student.status || 'active';

        const age = calculateAge(birthDate);
        const totalXP = student.totalXP ?? student.totalxp ?? 0;

        const debtCellHtml = unpaidDebtCount > 0
            ? `<span class="row-debt-badge" title="${escapeHtml(unpaidDebtCount + ' ta qarz: ' + formatMoney(unpaidDebtAmount))}">
                    <i class="fas fa-exclamation-circle"></i> ${unpaidDebtCount} ta (${escapeHtml(formatMoney(unpaidDebtAmount))})
               </span>`
            : `<span class="row-debt-clear"><i class="fas fa-check"></i> Yo'q</span>`;

        const countdownInitial = (typeof Utils !== 'undefined' && typeof Utils.formatCountdown === 'function')
            ? Utils.formatCountdown(nextPaymentDate, statusVal, 'compact')
            : { text: '—', paused: false, due: false };

        return `
            <tr>
                <td>${index + 1}</td>
                <td>
                    <div class="student-name-cell">
                        ${getStudentAvatarHtml(student)}
                        <strong>${escapeHtml(fullName)}</strong>
                    </div>
                </td>
                <td>${SVG_ICONS.mail} ${email ? escapeHtml(email) : '—'}</td>
                <td>${SVG_ICONS.phone} ${student.phone ? escapeHtml(student.phone) : '—'}</td>
                <td>${SVG_ICONS.teacher} ${escapeHtml(student.teacherName || '—')}</td>
                <td><span class="age-badge">${SVG_ICONS.calendar} ${age === '—' ? '—' : age + ' yosh'}</span></td>
                <td><span style="display:inline-flex;align-items:center;gap:4px;color:#ff9500;font-weight:600;">${SVG_ICONS.star} ${totalXP}</span></td>
                <td>
                    <div class="student-amount-cell">
                        <span title="${escapeHtml(paymentFormatted)}" style="display:inline-flex;align-items:center;gap:4px;color:#007aff;font-weight:700;">
                            ${SVG_ICONS.money} ${escapeHtml(paymentFormatted)}
                        </span>
                        <span class="payment-type-badge">${escapeHtml(paymentTypeLabel)}</span>
                    </div>
                </td>
                <td>
                    <span title="Haftalik: ${lessonCount} ta dars, ${subjectCount} ta fan, ${weeklyHours} soat"
                          style="display:inline-flex;align-items:center;gap:4px;color:#007aff;font-weight:600;">
                        ${SVG_ICONS.book} ${lessonCount} ta dars
                    </span>
                    ${subjectCount > 0 ? `<span style="display:inline-flex;align-items:center;gap:4px;margin-left:8px;font-size:0.7rem;color:var(--text-muted);">(${subjectCount} ta fan)</span>` : ''}
                    ${weeklyHours !== '0:00' ? `<span style="display:inline-flex;align-items:center;gap:4px;margin-left:8px;font-size:0.7rem;color:var(--text-muted);">${weeklyHours} soat</span>` : ''}
                </td>
                <td>
                    <span class="live-countdown-pill ${countdownInitial.paused ? 'paused' : ''} ${countdownInitial.due ? 'due' : ''}"
                          data-countdown-target="${escapeHtml(nextPaymentDate)}"
                          data-countdown-status="${escapeHtml(statusVal)}"
                          data-countdown-mode="compact">
                        ${escapeHtml(countdownInitial.text)}
                    </span>
                </td>
                <td>${debtCellHtml}</td>
                <td><span class="status-badge ${Utils.getStatusClass(statusVal)}">${Utils.formatStatus(statusVal)}</span></td>
                <td>
                    <div class="actions-container">
                        <button class="btn-view" onclick="viewStudent('${escapeHtml(sid)}')" title="Ko'rish">${SVG_ICONS.eye}</button>
                        <button class="btn-secondary" onclick="editStudent('${escapeHtml(sid)}')" title="Tahrirlash">${SVG_ICONS.edit}</button>
                        <button class="btn-danger" onclick="deleteStudent('${escapeHtml(sid)}')" title="O'chirish">${SVG_ICONS.trash}</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    if (window.I18N && I18N.updateUI) I18N.updateUI();

    if (typeof Utils !== 'undefined' && typeof Utils.startCountdownLoop === 'function') {
        Utils.startCountdownLoop(handleDueCountdownTick);
    }
}

function computePaymentBreakdown(amount, paymentType) {
    const val = parseMoneyNumber(amount);
    if (normalizeStudentPaymentType(paymentType) === 'daily') {
        return {
            monthly: val * 30,
            yearly: val * 365,
            daily: val
        };
    }
    return {
        monthly: val,
        yearly: val * 12,
        daily: Math.round(val / 30)
    };
}

function updatePaymentCardUI(prefix, amount, paymentType) {
    const isDaily = normalizeStudentPaymentType(paymentType) === 'daily';
    const breakdown = computePaymentBreakdown(amount, paymentType);

    const monthlyLabelEl = document.getElementById(`${prefix}MonthlyLabel`);
    const yearlyLabelEl = document.getElementById(`${prefix}YearlyLabel`);
    const dailyLabelEl = document.getElementById(`${prefix}DailyLabel`);
    const monthlyEl = document.getElementById(`${prefix}DisplayMonthly`);
    const yearlyEl = document.getElementById(`${prefix}DisplayYearly`);
    const dailyEl = document.getElementById(`${prefix}DisplayDaily`);

    if (monthlyLabelEl) monthlyLabelEl.textContent = isDaily ? 'Oylik (30 kun)' : 'Oylik to\'lov';
    if (yearlyLabelEl) yearlyLabelEl.textContent = isDaily ? 'Yillik (365 kun)' : 'Yillik to\'lov';
    if (dailyLabelEl) dailyLabelEl.textContent = isDaily ? 'Kunlik to\'lov' : 'Kunlik (30 kun)';

    if (monthlyEl) monthlyEl.textContent = formatMoneyScrollable(breakdown.monthly);
    if (yearlyEl) yearlyEl.textContent = formatMoneyScrollable(breakdown.yearly);
    if (dailyEl) dailyEl.textContent = formatMoneyScrollable(breakdown.daily);
}

function getPaymentCardHTML(prefix, amount, paymentType = 'monthly_end') {
    const isDaily = normalizeStudentPaymentType(paymentType) === 'daily';
    const breakdown = computePaymentBreakdown(amount, paymentType);

    return `
        <div class="payment-info-card">
            <div class="payment-info-grid">
                <div class="payment-info-item monthly">
                    <span class="label">
                        <svg class="svg-icon" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                            <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                        </svg>
                        <span id="${prefix}MonthlyLabel">${isDaily ? 'Oylik (30 kun)' : 'Oylik to\'lov'}</span>
                    </span>
                    <span class="value" id="${prefix}DisplayMonthly">${formatMoneyScrollable(breakdown.monthly)}</span>
                </div>
                <div class="payment-info-item yearly">
                    <span class="label">
                        <svg class="svg-icon" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                            <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                            <line x1="3" y1="10" x2="21" y2="10"/><line x1="3" y1="14" x2="21" y2="14"/><line x1="3" y1="18" x2="21" y2="18"/>
                        </svg>
                        <span id="${prefix}YearlyLabel">${isDaily ? 'Yillik (365 kun)' : 'Yillik to\'lov'}</span>
                    </span>
                    <span class="value" id="${prefix}DisplayYearly">${formatMoneyScrollable(breakdown.yearly)}</span>
                </div>
                <div class="payment-info-item daily">
                    <span class="label">
                        <svg class="svg-icon" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                        </svg>
                        <span id="${prefix}DailyLabel">${isDaily ? 'Kunlik to\'lov' : 'Kunlik (30 kun)'}</span>
                    </span>
                    <span class="value" id="${prefix}DisplayDaily">${formatMoneyScrollable(breakdown.daily)}</span>
                </div>
            </div>
        </div>
    `;
}

// ═══════════════════════════════════════════════════════════
// DARS JADVALI (CLOUDFLARE STYLE)
// ═══════════════════════════════════════════════════════════
function createDayBlock(day, existingLessons = []) {
    const dayId = day.replace(/\s/g, '');
    const isChecked = existingLessons && existingLessons.length > 0;
    const lessonsHtml = isChecked
        ? existingLessons.map((l, i) => createLessonRow(day, l, i)).join('')
        : '';

    const dayTotal = calculateTotalHours(existingLessons);
    const infoText = isChecked ? `${existingLessons.length} dars • ${dayTotal}` : '';

    return `
        <div class="day-block ${isChecked ? 'active' : ''}" data-day-id="${dayId}">
            <div class="day-header">
                <label class="day-header-left" for="daycheck_${dayId}" onclick="toggleDayExpand(event, '${dayId}')">
                    <input type="checkbox"
                           class="day-check"
                           id="daycheck_${dayId}"
                           data-day="${day}"
                           data-day-id="${dayId}"
                           ${isChecked ? 'checked' : ''}
                           onchange="toggleDayBlock(this, '${dayId}')" />
                    <span class="day-name">${day}</span>
                    <i class="fas fa-chevron-down day-toggle-icon"></i>
                    <span id="dayinfo_${dayId}" class="day-info" style="${isChecked ? '' : 'display:none;'}">${infoText}</span>
                </label>
                <button type="button"
                        class="day-add-btn"
                        onclick="addLessonRow('${dayId}', '${day}')"
                        title="Dars qo'shish">
                    <i class="fas fa-plus"></i>
                    <span>Dars qo'sh</span>
                </button>
            </div>
            <div class="day-lessons" id="lessons_${dayId}" style="display:none;">
                ${lessonsHtml}
            </div>
        </div>
    `;
}

function createLessonRow(day, lessonData = null, index = 0) {
    const startVal = normalizeTimeValue(lessonData?.startTime || lessonData?.starttime || lessonData?.start_time, '09:00');
    const endVal = normalizeTimeValue(lessonData?.endTime || lessonData?.endtime || lessonData?.end_time, '10:00');
    const subjVal = String(lessonData?.subject || '').trim();
    const isGroupLesson = !!(lessonData && lessonData.isGroupLesson);
    const groupLabel = lessonData?.groupName || '';

    let subjectOptions = '<option value="">Fan tanlang...</option>';
    let matchedSubject = false;

    if (subjectsData && subjectsData.length > 0) {
        subjectsData.forEach(subject => {
            const val = String(subject.name || subject._id || subject.id || '');
            const label = subject.name || subject.title || 'Noma\'lum fan';
            const isMatch = subjVal && (
                subjVal.toLowerCase() === String(subject.name || '').trim().toLowerCase() ||
                subjVal.toLowerCase() === String(subject.title || '').trim().toLowerCase() ||
                subjVal === String(subject._id || '') ||
                subjVal === String(subject.id || '')
            );
            if (isMatch) matchedSubject = true;
            subjectOptions += `<option value="${escapeHtml(val)}" ${isMatch ? 'selected' : ''}>${escapeHtml(label)}</option>`;
        });
    }

    if (subjVal && !matchedSubject) {
        subjectOptions += `<option value="${escapeHtml(subjVal)}" selected>${escapeHtml(subjVal)}</option>`;
    }

    if (isGroupLesson) {
        return `
            <div class="lesson-row" data-day="${day}" data-group-lesson="true" title="Guruh darsi (Guruhlar bo'limidan tahrirlanadi)">
                <div class="lesson-time">
                    <input type="time" class="lesson-start" value="${startVal}" disabled />
                    <span class="time-sep">—</span>
                    <input type="time" class="lesson-end" value="${endVal}" disabled />
                </div>
                <select class="lesson-subject" disabled>${subjectOptions}</select>
                <span class="lesson-group-badge"><i class="fas fa-users"></i> ${escapeHtml(groupLabel || 'Guruh')}</span>
            </div>
        `;
    }

    return `
        <div class="lesson-row" data-day="${day}">
            <div class="lesson-time">
                <input type="time" class="lesson-start" value="${startVal}"
                       onchange="updateDayInfoLabel('${day.replace(/\s/g, '')}')" />
                <span class="time-sep">—</span>
                <input type="time" class="lesson-end" value="${endVal}"
                       onchange="updateDayInfoLabel('${day.replace(/\s/g, '')}')" />
            </div>
            <select class="lesson-subject">${subjectOptions}</select>
            <button type="button" class="lesson-remove"
                    onclick="removeLessonRow(this, '${day}')" title="O'chirish">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
}

function updateScheduleSummaryBadge() {
    const pill = document.getElementById('scheduleSummaryPill');
    if (!pill) return;
    const activeDays = [];
    document.querySelectorAll('#dayBlocksContainer .day-block').forEach(block => {
        const cb = block.querySelector('.day-check');
        if (!cb || !cb.checked) return;
        const count = block.querySelectorAll('.lesson-row').length;
        if (count > 0) activeDays.push(`${cb.dataset.day}: ${count}`);
    });
    if (activeDays.length > 0) {
        pill.textContent = activeDays.join(', ');
        pill.style.display = 'inline-block';
    } else {
        pill.style.display = 'none';
    }
}

function updateDayInfoLabel(dayId) {
    const lessonsDiv = document.getElementById('lessons_' + dayId);
    const infoEl = document.getElementById('dayinfo_' + dayId);
    if (!lessonsDiv || !infoEl) return;

    const rows = lessonsDiv.querySelectorAll('.lesson-row');
    if (rows.length === 0) {
        infoEl.textContent = '';
        infoEl.style.display = 'none';
        updateScheduleSummaryBadge();
        return;
    }

    const dayBlock = lessonsDiv.closest('.day-block');
    const lessons = collectLessonsFromBlock(dayBlock, true);
    const total = calculateTotalHours(lessons);
    infoEl.textContent = `${rows.length} dars • ${total}`;
    infoEl.style.display = '';
    updateScheduleSummaryBadge();
}

function removeLessonRow(button, day) {
    const dayId = day.replace(/\s/g, '');
    const row = button.closest('.lesson-row');
    const lessonsDiv = document.getElementById('lessons_' + dayId);
    const checkbox = document.getElementById('daycheck_' + dayId);
    const dayBlock = lessonsDiv ? lessonsDiv.closest('.day-block') : null;

    if (row) row.remove();
    const remaining = lessonsDiv ? lessonsDiv.querySelectorAll('.lesson-row').length : 0;

    if (remaining === 0) {
        if (checkbox) checkbox.checked = false;
        if (lessonsDiv) {
            lessonsDiv.style.display = 'none';
            lessonsDiv.innerHTML = '';
        }
        if (dayBlock) { dayBlock.classList.remove('active'); dayBlock.classList.remove('expanded'); }
    }
    updateDayInfoLabel(dayId);
}

function collectLessonsFromBlock(block, includeGroupLessons = false) {
    const lessons = [];
    if (!block) return lessons;
    const day = block.querySelector('.day-check')?.dataset.day;
    if (!day) return lessons;

    block.querySelectorAll('.lesson-row').forEach(row => {
        if (!includeGroupLessons && row.dataset.groupLesson === 'true') return;
        const start = row.querySelector('.lesson-start')?.value;
        const end = row.querySelector('.lesson-end')?.value;
        const subjectSelect = row.querySelector('.lesson-subject');
        const subj = subjectSelect ? subjectSelect.value.trim() : '';
        if (start && end) {
            lessons.push({ day, startTime: start, endTime: end, subject: subj });
        }
    });
    return lessons;
}

function toggleDayBlock(checkbox, dayId) {
    const lessonsDiv = document.getElementById('lessons_' + dayId);
    const dayBlock = checkbox.closest('.day-block');
    if (!lessonsDiv) return;

    if (checkbox.checked) {
        if (dayBlock) dayBlock.classList.add('active');
        lessonsDiv.style.display = dayBlock && dayBlock.classList.contains('expanded') ? '' : 'none';
        if (!lessonsDiv.querySelector('.lesson-row')) {
            lessonsDiv.insertAdjacentHTML('beforeend', createLessonRow(checkbox.dataset.day, null, 0));
        }
    } else {
        if (lessonsDiv.querySelector('.lesson-row[data-group-lesson="true"]')) {
            checkbox.checked = true;
            showError('Guruh darsini bu yerdan o\'chirib bo\'lmaydi (Guruhlar bo\'limidan tahrirlang).');
            return;
        }
        lessonsDiv.style.display = 'none';
        lessonsDiv.innerHTML = '';
        if (dayBlock) { dayBlock.classList.remove('active'); dayBlock.classList.remove('expanded'); }
    }
    updateDayInfoLabel(dayId);
}

function toggleDayExpand(event, dayId) {
    if (event.target.closest('.day-check')) return;
    event.preventDefault();
    const lessonsDiv = document.getElementById('lessons_' + dayId);
    const dayBlock = lessonsDiv ? lessonsDiv.closest('.day-block') : null;
    if (!lessonsDiv || !dayBlock) return;
    const expanded = dayBlock.classList.toggle('expanded');
    lessonsDiv.style.display = expanded ? '' : 'none';
}

function addLessonRow(dayId, day) {
    const lessonsDiv = document.getElementById('lessons_' + dayId);
    const checkbox = document.getElementById('daycheck_' + dayId);
    const dayBlock = checkbox ? checkbox.closest('.day-block') : null;
    if (!lessonsDiv) return;

    lessonsDiv.insertAdjacentHTML('beforeend', createLessonRow(day, null, lessonsDiv.querySelectorAll('.lesson-row').length));

    if (checkbox) {
        checkbox.checked = true;
        lessonsDiv.style.display = '';
    }
    if (dayBlock) { dayBlock.classList.add('active'); dayBlock.classList.add('expanded'); }
    updateDayInfoLabel(dayId);

    const rows = lessonsDiv.querySelectorAll('.lesson-row');
    const lastRow = rows[rows.length - 1];
    if (lastRow) {
        const startInput = lastRow.querySelector('.lesson-start');
        if (startInput) startInput.focus();
    }
}

function collectLessons() {
    const lessons = [];
    document.querySelectorAll('#dayBlocksContainer .day-block').forEach(block => {
        const checkbox = block.querySelector('.day-check');
        if (!checkbox || !checkbox.checked) return;
        lessons.push(...collectLessonsFromBlock(block, false));
    });
    return lessons;
}

function togglePassword(inputId, button) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const icon = button.querySelector('i');
    if (input.type === 'password') { input.type = 'text'; icon.className = 'fas fa-eye-slash'; }
    else { input.type = 'password'; icon.className = 'fas fa-eye'; }
}

function previewAvatarFile(containerId, file) {
    const previewEl = document.getElementById(containerId);
    if (!previewEl) return;

    if (file.type.startsWith('video/')) {
        previewEl.innerHTML = `<video src="${URL.createObjectURL(file)}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;"></video>`;
    } else if (file.type === 'image/gif') {
        previewEl.innerHTML = `<img src="${URL.createObjectURL(file)}" style="width:100%;height:100%;object-fit:cover;">`;
    } else {
        const reader = new FileReader();
        reader.onload = (ev) => {
            previewEl.innerHTML = `<img src="${ev.target.result}" style="width:100%;height:100%;object-fit:cover;">`;
        };
        reader.readAsDataURL(file);
    }
}

// ═══════════════════════════════════════════════════════════
// YANGI O'QUVCHI MODAL
// ═══════════════════════════════════════════════════════════
function showAddStudentModal() {
    injectStudentSkeletonStyles();
    let selectedAvatarFile = null;
    const defaultStartInput = toTashkentInputValue(new Date().toISOString());

    const modal = document.createElement('div');
    modal.className = 'modal show';
    modal.setAttribute('data-student-modal', 'true');
    modal.innerHTML = `
        <div class="modal-content student-modal-content">
            <div class="modal-header">
                <h3>${SVG_ICONS.user} Yangi o'quvchi</h3>
                <button type="button" class="modal-close" onclick="this.closest('.modal').remove()">×</button>
            </div>

            <form id="addStudentForm" class="student-modal-form">
                <div class="modal-body">
                    <div style="display:flex; align-items:center; gap:20px; margin-bottom:20px; padding:16px; background:var(--bg-hover); border-radius:12px; border:1px dashed var(--border-color);">
                        <div id="addStudentAvatarPreview" style="width:80px; height:80px; border-radius:50%; background:var(--btn-primary-bg); display:flex; align-items:center; justify-content:center; font-size:2rem; font-weight:bold; color:var(--btn-primary-color); overflow:hidden; flex-shrink:0; border:2px solid var(--border-color);">
                            X
                        </div>
                        <div style="display:flex; flex-direction:column; gap:8px;">
                            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                <button type="button" id="btnCameraAvatarAdd" class="btn-secondary" style="padding:6px 12px; font-size:0.8rem; width:auto;">
                                    <i class="fas fa-camera"></i> Kamera
                                </button>
                                <button type="button" id="btnUploadAvatarAdd" class="btn-secondary" style="padding:6px 12px; font-size:0.8rem; width:auto;">
                                    <i class="fas fa-upload"></i> Galareya
                                </button>
                            </div>
                            <span style="font-size:0.75rem; color:var(--text-muted);">Rasm, GIF, Video (20 sek) • 5 MB gacha</span>
                        </div>
                    </div>

                    <div class="student-form-grid">
                        <div class="form-group">
                            <label>F.I.SH *</label>
                            <input type="text" id="studentName" placeholder="F.I.SH" required
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                        </div>
                        <div class="form-group">
                            <label>Email</label>
                            <input type="email" id="studentEmail" placeholder="email@example.com"
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                        </div>
                    </div>
                    <div class="student-form-grid">
                        <div class="form-group">
                            <label>Parol *</label>
                            <div style="position:relative;">
                                <input type="password" id="studentPassword" placeholder="••••••" required
                                       style="width:100%;padding:8px 36px 8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                                <button type="button" onclick="togglePassword('studentPassword',this)"
                                        style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:var(--text-muted);">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Telefon *</label>
                            <input type="tel" id="studentPhone" required placeholder="+998 90 123 45 67"
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                        </div>
                    </div>
                    <div class="student-form-grid">
                        <div class="form-group">
                            <label>O'qituvchi *</label>
                            <select id="studentTeacher" required
                                    style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;">
                                <option value="">O'qituvchi tanlang</option>
                                ${teachersData.map(t => `<option value="${escapeHtml(getTeacherId(t))}">${escapeHtml(t.fullName || t.fullname)}</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Tug'ilgan sana</label>
                            <input type="date" id="studentBirthDate"
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                        </div>
                    </div>
                    <div class="student-form-grid">
                        <div class="form-group">
                            <label id="studentAmountLabel">Oylik to'lov (so'm)</label>
                            <input type="number" id="studentMonthlyPayment" placeholder="0" min="0"
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                        </div>
                        <div class="form-group">
                            <label>Guruh</label>
                            <select id="studentGroup"
                                    style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;">
                                ${buildGroupSelectOptions('')}
                            </select>
                        </div>
                    </div>

                    <div class="payment-schedule-card">
                        <div class="payment-schedule-card-title">
                            ${SVG_ICONS.clock}
                            <span>To'lov rejasi va hisoblash vaqti</span>
                        </div>
                        <div class="student-form-grid">
                            <div class="form-group" style="margin-bottom:0;">
                                <label>To'lov turi *</label>
                                <select id="studentPaymentType"
                                        style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;">
                                    <option value="monthly_end" selected>Oylik (oy oxirida)</option>
                                    <option value="monthly_advance">Oylik (oldindan / oy boshida)</option>
                                    <option value="daily">Kunlik to'laydi</option>
                                </select>
                            </div>
                            <div class="form-group" style="margin-bottom:0;">
                                <label>Qachondan ishga tushsin? (Toshkent vaqti)</label>
                                <input type="datetime-local" id="studentPaymentStartDate" step="1" value="${escapeHtml(defaultStartInput)}"
                                       style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                            </div>
                        </div>
                        <div class="payment-schedule-hint" id="addPaymentRuleHint">
                            ${escapeHtml(getPaymentRuleHint('monthly_end'))}
                        </div>
                    </div>

                    <div class="form-group">
                        <label>${SVG_ICONS.comment} Izoh (ixtiyoriy)</label>
                        <textarea id="studentComment" placeholder="O'quvchi haqida qo'shimcha ma'lumot..." rows="3"
                                  style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);resize:vertical;font-family:inherit;box-sizing:border-box;"></textarea>
                    </div>

                    ${getPaymentCardHTML('add', 0, 'monthly_end')}

                    <div class="form-group">
                        <label style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
                            <i class="fas fa-calendar-alt"></i> Dars jadvali
                            <span style="font-size:0.7rem;color:var(--text-muted);">(qatnashadigan kunlar)</span>
                            <span id="scheduleSummaryPill" class="schedule-summary-pill" style="display:none;"></span>
                        </label>
                        <div id="dayBlocksContainer">
                            ${CANONICAL_DAYS.map(day => createDayBlock(day, [])).join('')}
                        </div>
                    </div>
                </div>

                <div class="modal-footer" style="display:flex;gap:8px;justify-content:flex-end;">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()"
                            style="width:auto;padding:8px 20px;font-size:0.85rem;">Bekor qilish</button>
                    <button type="submit" class="btn-primary"
                            style="width:auto;padding:8px 20px;font-size:0.85rem;"><i class="fas fa-save"></i> Saqlash</button>
                </div>
            </form>
        </div>
    `;
    document.body.appendChild(modal);

    const bodyEl = modal.querySelector('.modal-body');
    if (bodyEl) bodyEl.scrollTop = 0;

    document.getElementById('btnCameraAvatarAdd').addEventListener('click', () => {
        if (typeof AvatarUpload === 'undefined') return;
        AvatarUpload.openForNew('student', (file) => {
            if (typeof AvatarMedia !== 'undefined' && typeof AvatarMedia.processFile === 'function') {
                AvatarMedia.processFile(file, 'addStudentAvatarPreview', (processedFile) => {
                    selectedAvatarFile = processedFile;
                });
            } else if (file.type.startsWith('video/') || file.type === 'image/gif') {
                selectedAvatarFile = file;
                previewAvatarFile('addStudentAvatarPreview', file);
            } else {
                openImageCropper(file, (croppedFile) => {
                    selectedAvatarFile = croppedFile;
                    previewAvatarFile('addStudentAvatarPreview', croppedFile);
                });
            }
        });
    });

    document.getElementById('btnUploadAvatarAdd').addEventListener('click', () => {
        if (typeof AvatarUpload === 'undefined') return;
        AvatarUpload.openFilePicker((file) => {
            if (file.type.startsWith('video/') || file.type === 'image/gif') {
                selectedAvatarFile = file;
                previewAvatarFile('addStudentAvatarPreview', file);
            } else {
                openImageCropper(file, (croppedFile) => {
                    selectedAvatarFile = croppedFile;
                    previewAvatarFile('addStudentAvatarPreview', croppedFile);
                });
            }
        });
    });

    const addAmountInput = document.getElementById('studentMonthlyPayment');
    const addTypeSelect = document.getElementById('studentPaymentType');
    const addAmountLabel = document.getElementById('studentAmountLabel');
    const addHintEl = document.getElementById('addPaymentRuleHint');

    function refreshAddPaymentUI() {
        const pType = normalizeStudentPaymentType(addTypeSelect ? addTypeSelect.value : 'monthly_end');
        const amt = parseMoneyNumber(addAmountInput ? addAmountInput.value : 0);
        if (addAmountLabel) {
            addAmountLabel.textContent = pType === 'daily' ? 'Kunlik to\'lov (so\'m)' : 'Oylik to\'lov (so\'m)';
        }
        if (addHintEl) {
            addHintEl.textContent = getPaymentRuleHint(pType);
        }
        updatePaymentCardUI('add', amt, pType);
    }

    if (addAmountInput) addAmountInput.addEventListener('input', refreshAddPaymentUI);
    if (addTypeSelect) addTypeSelect.addEventListener('change', refreshAddPaymentUI);

    if (window.I18N && I18N.updateUI) I18N.updateUI();

    modal.querySelector('#addStudentForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const fullName = modal.querySelector('#studentName').value.trim();
        const email = modal.querySelector('#studentEmail').value.trim();
        const password = modal.querySelector('#studentPassword').value;
        const phone = modal.querySelector('#studentPhone').value.trim();
        const teacherId = modal.querySelector('#studentTeacher').value;
        const birthDate = modal.querySelector('#studentBirthDate').value;
        const paymentAmount = parseMoneyNumber(modal.querySelector('#studentMonthlyPayment').value);
        const paymentType = normalizeStudentPaymentType(modal.querySelector('#studentPaymentType').value);
        const paymentStartInput = modal.querySelector('#studentPaymentStartDate').value;
        const paymentStartDate = tashkentInputToIso(paymentStartInput);
        const group = modal.querySelector('#studentGroup').value.trim();
        const comment = modal.querySelector('#studentComment').value.trim();

        if (!fullName || !password || !teacherId || phone.replace(/\D/g, '').length < 9) {
            showError('F.I.SH, telefon, parol va o\'qituvchini to\'ldiring! Telefon ota-ona paneliga kirish uchun kerak.');
            return;
        }
        if (!(paymentAmount > 0)) {
            showError('To\'lov summasini kiriting (0 dan katta bo\'lishi kerak) — aks holda qarz/taymer ishlamaydi!');
            return;
        }
        if (password.length < 6) {
            showError('Parol kamida 6 ta belgi bo\'lishi kerak!');
            return;
        }

        const lessons = collectLessons();
        const totalHours = calculateTotalHours(lessons);
        const submitBtn = e.target.querySelector('[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';

        try {
            const payload = {
                fullName,
                email,
                phone,
                password,
                teacherId,
                birthDate,
                monthlyPayment: paymentAmount,
                paymentAmount,
                paymentType,
                group,
                comment,
                workingHours: totalHours
            };
            if (paymentStartDate) payload.paymentStartDate = paymentStartDate;

            const studentData = await API.createStudent(payload);

            if (studentData.success) {
                const studentId = getStudentId(studentData.data);
                let lessonWarning = null;

                if (selectedAvatarFile && studentId) {
                    await API.uploadAvatar('student', studentId, selectedAvatarFile);
                }

                if (lessons.length > 0 && studentId) {
                    const selectedTeacher = teachersData.find(t => getTeacherId(t) === String(teacherId));
                    const defaultSubj = selectedTeacher?.subject || '';

                    const results = await Promise.all(lessons.map(lesson =>
                        API.createStudentLesson({
                            studentId,
                            day: lesson.day,
                            startTime: lesson.startTime,
                            endTime: lesson.endTime,
                            subject: lesson.subject || defaultSubj
                        })
                    ));
                    const failed = results.find(r => !r || !r.success);
                    if (failed) lessonWarning = failed.message || 'Dars jadvali saqlanmadi';
                }

                window._studentsMutationAt = Date.now();
                if (studentData.data) {
                    const upd = studentData.data;
                    const idx = studentsData.findIndex(x => String(getStudentId(x)) === String(studentId));
                    if (idx >= 0) studentsData[idx] = { ...studentsData[idx], ...upd };
                    else studentsData.unshift(upd);
                    filterStudents();
                }
                modal.remove();
                if (lessonWarning) {
                    showError('O\'quvchi qo\'shildi, lekin dars jadvalida xato: ' + lessonWarning);
                } else {
                    showSuccess('O\'quvchi qo\'shildi!');
                }
                await loadData(true);
            } else {
                showError(studentData.message || 'Xatolik!');
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
            }
        } catch (error) {
            console.error('❌ Student yaratish xatosi:', error);
            showError('Tarmoq xatosi!');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
        }
    });
}

// ═══════════════════════════════════════════════════════════
// TAHRIRLASH MODAL
// ═══════════════════════════════════════════════════════════

function showStudentEditLoadingModal(title) {
    document.querySelectorAll('.edit-loading-modal').forEach(m=>m.remove());
    const m=document.createElement('div'); m.className='modal show edit-loading-modal';
    m.innerHTML=`<div class="modal-content" style="max-width:720px;"><div class="modal-header"><h3><i class="fas fa-spinner fa-spin"></i> ${title}</h3><button type="button" class="modal-close" onclick="this.closest('.modal').remove()">×</button></div><div class="modal-body" aria-busy="true"><div style="display:flex;gap:20px;align-items:center;margin-bottom:20px;"><div class="skeleton-box skeleton-circle" style="width:80px;height:80px;border-radius:50%;"></div><div style="flex:1;"><div class="skeleton-box skeleton-line" style="height:18px;width:55%;margin-bottom:10px;"></div><div class="skeleton-box skeleton-line" style="height:14px;width:35%;"></div></div></div>${'<div class="skeleton-box skeleton-line" style="height:42px;margin-bottom:14px;"></div>'.repeat(6)}<p style="text-align:center;color:var(--text-muted);">Yuklanmoqda...</p></div></div>`;
    document.body.appendChild(m); return m;
}
function withStudentEditTimeout(promise, ms=15000){ return Promise.race([promise,new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),ms))]); }

async function editStudent(id) {
    injectStudentSkeletonStyles();
    let student = studentsData.find(s => getStudentId(s) === String(id));
    if (!student) {
        showError('O\'quvchi topilmadi!');
        return;
    }
    const loadingModal = showStudentEditLoadingModal('Tahrirlash');

    let existingLessons = Array.isArray(student.lessons) ? [...student.lessons] : [];
    try {
        const [freshRes, lessonsRes] = await withStudentEditTimeout(Promise.all([
            API.getStudent(id).catch(() => ({ success: false })),
            API.getStudentLessons({ studentId: id }).catch(() => ({ success: false }))
        ]));
        if (freshRes && freshRes.success && freshRes.data) {
            student = { ...student, ...freshRes.data };
        }
        if (lessonsRes && lessonsRes.success) {
            existingLessons = lessonsRes.data || [];
            student.lessons = existingLessons;
        }
    } catch (error) {
        console.error('O\'quvchi ma\'lumotlarini yuklash xatosi:', error);
    }

    const lessonsByDay = {};
    CANONICAL_DAYS.forEach(d => { lessonsByDay[d] = []; });
    let orphanCount = 0;

    existingLessons.forEach(l => {
        const dayKey = normalizeDayName(l.day ?? l.kun ?? l.weekday ?? l.dayName ?? l.day_name);
        if (dayKey && lessonsByDay[dayKey]) {
            lessonsByDay[dayKey].push({
                ...l,
                day: dayKey,
                startTime: l.startTime || l.starttime || l.start_time || '',
                endTime: l.endTime || l.endtime || l.end_time || ''
            });
        } else {
            orphanCount++;
        }
    });

    const fullName = getStudentFullName(student);
    const email = getStudentEmail(student);
    const birthDate = getStudentBirthDate(student);
    const paymentAmount = getStudentPaymentAmount(student);
    const paymentType = normalizeStudentPaymentType(student.paymentType || student.paymenttype);
    const rawStartIso = student.paymentStartDate || student.paymentstartdate || '';
    const initialPaymentStartInput = rawStartIso ? toTashkentInputValue(rawStartIso) : '';
    const comment = student.comment || '';
    const currentTeacherId = String(student.teacherId || student.teacherid || '');
    const currentGroup = student.group || '';
    const currentStatus = student.status || 'active';
    const hasTeacherInList = teachersData.some(t => getTeacherId(t) === currentTeacherId);

    let selectedAvatarFile = null;
    let removeAvatarFlag = false;
    let currentAvatarUrl = student.avatar || null;

    const modal = document.createElement('div');
    modal.className = 'modal show';
    modal.setAttribute('data-student-modal', 'true');
    modal.innerHTML = `
        <div class="modal-content student-modal-content">
            <div class="modal-header">
                <h3>${SVG_ICONS.edit} Tahrirlash</h3>
                <button type="button" class="modal-close" onclick="this.closest('.modal').remove()">×</button>
            </div>

            <form id="editStudentForm" class="student-modal-form">
                <div class="modal-body">
                    <div style="display:flex; align-items:center; gap:20px; margin-bottom:20px; padding:16px; background:var(--bg-hover); border-radius:12px; border:1px dashed var(--border-color);">
                        <div id="editStudentAvatarPreview" style="width:80px; height:80px; border-radius:50%; background:var(--btn-primary-bg); display:flex; align-items:center; justify-content:center; font-size:2rem; font-weight:bold; color:var(--btn-primary-color); overflow:hidden; flex-shrink:0; border:2px solid var(--border-color);">
                            ${currentAvatarUrl ? (
                                currentAvatarUrl.match(/\.(mp4|webm|mov|m4v)(\?|#|$)/i)
                                ? `<video src="${escapeHtml(currentAvatarUrl)}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;"></video>`
                                : `<img src="${escapeHtml(currentAvatarUrl)}" style="width:100%;height:100%;object-fit:cover;">`
                            ) : escapeHtml(getInitials(fullName))}
                        </div>
                        <div style="display:flex; flex-direction:column; gap:8px;">
                            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                <button type="button" id="btnCameraAvatarEdit" class="btn-secondary" style="padding:6px 12px; font-size:0.8rem; width:auto;">
                                    <i class="fas fa-camera"></i> Kamera
                                </button>
                                <button type="button" id="btnUploadAvatarEdit" class="btn-secondary" style="padding:6px 12px; font-size:0.8rem; width:auto;">
                                    <i class="fas fa-upload"></i> Galareya
                                </button>
                                <button type="button" id="btnRemoveAvatarEdit" class="btn-danger" style="padding:6px 12px; font-size:0.8rem; width:auto; display:${currentAvatarUrl ? 'inline-flex' : 'none'};">
                                    <i class="fas fa-trash"></i> O'chirish
                                </button>
                            </div>
                            <span style="font-size:0.75rem; color:var(--text-muted);">Rasm, GIF, Video (20 sek) • 5 MB gacha</span>
                        </div>
                    </div>

                    <div class="student-form-grid">
                        <div class="form-group">
                            <label>F.I.SH *</label>
                            <input type="text" id="editStudentName" value="${escapeHtml(fullName)}" required
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                        </div>
                        <div class="form-group">
                            <label>Email</label>
                            <input type="email" id="editStudentEmail" value="${escapeHtml(email)}" placeholder="email@example.com"
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                        </div>
                    </div>
                    <div class="student-form-grid">
                        <div class="form-group">
                            <label>Telefon</label>
                            <input type="text" id="editStudentPhone" value="${escapeHtml(student.phone || '')}"
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                        </div>
                        <div class="form-group">
                            <label>O'qituvchi *</label>
                            <select id="editStudentTeacher" required
                                    style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;">
                                ${!hasTeacherInList && currentTeacherId ? `<option value="${escapeHtml(currentTeacherId)}" selected>${escapeHtml(student.teacherName || 'Joriy o\'qituvchi')}</option>` : ''}
                                ${teachersData.map(t => `<option value="${escapeHtml(getTeacherId(t))}" ${getTeacherId(t) === currentTeacherId ? 'selected' : ''}>${escapeHtml(t.fullName || t.fullname)}</option>`).join('')}
                            </select>
                        </div>
                    </div>
                    <div class="student-form-grid">
                        <div class="form-group">
                            <label>Tug'ilgan sana</label>
                            <input type="date" id="editStudentBirthDate" value="${escapeHtml(birthDate)}"
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                        </div>
                        <div class="form-group">
                            <label id="editStudentAmountLabel">${paymentType === 'daily' ? 'Kunlik to\'lov (so\'m)' : 'Oylik to\'lov (so\'m)'}</label>
                            <input type="number" id="editStudentMonthlyPayment" placeholder="0" value="${paymentAmount > 0 ? paymentAmount : ''}" min="0"
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                        </div>
                    </div>
                    <div class="student-form-grid">
                        <div class="form-group">
                            <label>Guruh</label>
                            <select id="editStudentGroup"
                                    style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;">
                                ${buildGroupSelectOptions(currentGroup)}
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Holati</label>
                            <select id="editStudentStatus"
                                    style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;">
                                <option value="active" ${currentStatus === 'active' ? 'selected' : ''}>Faol</option>
                                <option value="inactive" ${currentStatus === 'inactive' ? 'selected' : ''}>Faol emas</option>
                                <option value="frozen" ${currentStatus === 'frozen' ? 'selected' : ''}>Muzlatilgan</option>
                                <option value="blocked" ${currentStatus === 'blocked' ? 'selected' : ''}>Bloklangan</option>
                            </select>
                        </div>
                    </div>

                    <div class="payment-schedule-card">
                        <div class="payment-schedule-card-title">
                            ${SVG_ICONS.clock}
                            <span>To'lov rejasi va hisoblash vaqti</span>
                        </div>
                        <div class="student-form-grid">
                            <div class="form-group" style="margin-bottom:0;">
                                <label>To'lov turi *</label>
                                <select id="editStudentPaymentType"
                                        style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;">
                                    <option value="monthly_end" ${paymentType === 'monthly_end' ? 'selected' : ''}>Oylik (oy oxirida)</option>
                                    <option value="monthly_advance" ${paymentType === 'monthly_advance' ? 'selected' : ''}>Oylik (oldindan / oy boshida)</option>
                                    <option value="daily" ${paymentType === 'daily' ? 'selected' : ''}>Kunlik to'laydi</option>
                                </select>
                            </div>
                            <div class="form-group" style="margin-bottom:0;">
                                <label>Qachondan ishga tushsin? (Toshkent vaqti)</label>
                                <input type="datetime-local" id="editStudentPaymentStartDate" step="1" value="${escapeHtml(initialPaymentStartInput)}"
                                       style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                            </div>
                        </div>
                        <div class="payment-schedule-hint" id="editPaymentRuleHint">
                            ${escapeHtml(getPaymentRuleHint(paymentType))}
                        </div>
                    </div>

                    <div class="form-group" style="padding:14px;background:var(--bg-hover);border-radius:10px;border:1px dashed var(--color-warning);margin-bottom:16px;">
                        <label style="display:flex;align-items:center;gap:6px;margin-bottom:8px;color:var(--color-warning);font-weight:700;">
                            <i class="fas fa-key"></i> Parolni o'zgartirish (ixtiyoriy)
                        </label>
                        <div style="position:relative;">
                            <input type="password" id="editStudentPassword" placeholder="Yangi parol kiriting..."
                                   style="width:100%;padding:10px 44px 10px 14px;border:2px solid var(--border-color);border-radius:8px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;font-size:0.9rem;" />
                            <button type="button" onclick="togglePassword('editStudentPassword',this)"
                                    style="position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:var(--text-muted);font-size:1rem;">
                                <i class="fas fa-eye"></i>
                            </button>
                        </div>
                        <small style="font-size:0.7rem;color:var(--text-muted);display:block;margin-top:6px;">
                            <i class="fas fa-info-circle"></i> Kamida 6 ta belgi. Bo'sh qoldirsangiz parol o'zgarmaydi.
                        </small>
                    </div>

                    <div class="form-group">
                        <label>${SVG_ICONS.comment} Izoh (ixtiyoriy)</label>
                        <textarea id="editStudentComment" placeholder="O'quvchi haqida qo'shimcha ma'lumot..." rows="3"
                                  style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);resize:vertical;font-family:inherit;box-sizing:border-box;">${escapeHtml(comment)}</textarea>
                    </div>

                    ${getPaymentCardHTML('edit', paymentAmount, paymentType)}

                    <div class="form-group">
                        <label style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
                            <i class="fas fa-calendar-alt"></i> Dars jadvali
                            <span id="scheduleSummaryPill" class="schedule-summary-pill" style="display:none;"></span>
                        </label>
                        ${orphanCount > 0 ? `<div style="margin-bottom:8px;padding:8px 12px;border-radius:8px;background:rgba(255,149,0,0.12);color:#ff9500;font-size:0.78rem;">⚠️ Bazada kuni va vaqti bo'sh ${orphanCount} ta eski yozuv topildi. Kerakli kunga dars qo'shib "Saqlash" ni bossangiz yangilanadi.</div>` : ''}
                        <div id="dayBlocksContainer">
                            ${CANONICAL_DAYS.map(day => createDayBlock(day, lessonsByDay[day] || [])).join('')}
                        </div>
                    </div>
                </div>

                <div class="modal-footer" style="display:flex;gap:8px;justify-content:flex-end;">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()"
                            style="width:auto;padding:8px 20px;font-size:0.85rem;">Bekor qilish</button>
                    <button type="submit" class="btn-primary"
                            style="width:auto;padding:8px 20px;font-size:0.85rem;"><i class="fas fa-save"></i> Saqlash</button>
                </div>
            </form>
        </div>
    `;
    loadingModal.remove();
    document.body.appendChild(modal);

    const bodyEl = modal.querySelector('.modal-body');
    if (bodyEl) bodyEl.scrollTop = 0;
    updateScheduleSummaryBadge();

    function updateAvatarPreview(url, initial) {
        const previewEl = document.getElementById('editStudentAvatarPreview');
        const removeBtn = document.getElementById('btnRemoveAvatarEdit');
        if (url) {
            previewEl.innerHTML = `<img src="${escapeHtml(url)}" style="width:100%;height:100%;object-fit:cover;">`;
            if (removeBtn) removeBtn.style.display = 'inline-flex';
        } else {
            previewEl.textContent = initial;
            if (removeBtn) removeBtn.style.display = 'none';
        }
    }

    document.getElementById('btnCameraAvatarEdit').addEventListener('click', () => {
        if (typeof AvatarUpload === 'undefined') return;
        AvatarUpload.openForNew('student', (file) => {
            if (typeof AvatarMedia !== 'undefined' && typeof AvatarMedia.processFile === 'function') {
                AvatarMedia.processFile(file, 'editStudentAvatarPreview', (processedFile) => {
                    selectedAvatarFile = processedFile;
                    removeAvatarFlag = false;
                    document.getElementById('btnRemoveAvatarEdit').style.display = 'inline-flex';
                });
            } else if (file.type.startsWith('video/') || file.type === 'image/gif') {
                selectedAvatarFile = file;
                removeAvatarFlag = false;
                previewAvatarFile('editStudentAvatarPreview', file);
                document.getElementById('btnRemoveAvatarEdit').style.display = 'inline-flex';
            } else {
                openImageCropper(file, (croppedFile) => {
                    selectedAvatarFile = croppedFile;
                    removeAvatarFlag = false;
                    previewAvatarFile('editStudentAvatarPreview', croppedFile);
                    document.getElementById('btnRemoveAvatarEdit').style.display = 'inline-flex';
                });
            }
        });
    });

    document.getElementById('btnUploadAvatarEdit').addEventListener('click', () => {
        if (typeof AvatarUpload === 'undefined') return;
        AvatarUpload.openFilePicker((file) => {
            if (file.type.startsWith('video/') || file.type === 'image/gif') {
                selectedAvatarFile = file;
                removeAvatarFlag = false;
                previewAvatarFile('editStudentAvatarPreview', file);
                document.getElementById('btnRemoveAvatarEdit').style.display = 'inline-flex';
            } else {
                openImageCropper(file, (croppedFile) => {
                    selectedAvatarFile = croppedFile;
                    removeAvatarFlag = false;
                    previewAvatarFile('editStudentAvatarPreview', croppedFile);
                    document.getElementById('btnRemoveAvatarEdit').style.display = 'inline-flex';
                });
            }
        });
    });

    document.getElementById('btnRemoveAvatarEdit').addEventListener('click', () => {
        selectedAvatarFile = null;
        removeAvatarFlag = true;
        currentAvatarUrl = null;
        updateAvatarPreview(null, getInitials(fullName));
    });

    const editAmountInput = document.getElementById('editStudentMonthlyPayment');
    const editTypeSelect = document.getElementById('editStudentPaymentType');
    const editAmountLabel = document.getElementById('editStudentAmountLabel');
    const editHintEl = document.getElementById('editPaymentRuleHint');

    function refreshEditPaymentUI() {
        const pType = normalizeStudentPaymentType(editTypeSelect ? editTypeSelect.value : 'monthly_end');
        const amt = parseMoneyNumber(editAmountInput ? editAmountInput.value : 0);
        if (editAmountLabel) {
            editAmountLabel.textContent = pType === 'daily' ? 'Kunlik to\'lov (so\'m)' : 'Oylik to\'lov (so\'m)';
        }
        if (editHintEl) {
            editHintEl.textContent = getPaymentRuleHint(pType);
        }
        updatePaymentCardUI('edit', amt, pType);
    }

    if (editAmountInput) editAmountInput.addEventListener('input', refreshEditPaymentUI);
    if (editTypeSelect) editTypeSelect.addEventListener('change', refreshEditPaymentUI);

    if (window.I18N && I18N.updateUI) I18N.updateUI();

    modal.querySelector('#editStudentForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const newFullName = modal.querySelector('#editStudentName').value.trim();
        const newEmail = modal.querySelector('#editStudentEmail').value.trim();
        const phone = modal.querySelector('#editStudentPhone').value.trim();
        const teacherId = modal.querySelector('#editStudentTeacher').value;
        const newBirthDate = modal.querySelector('#editStudentBirthDate').value;
        const newPaymentAmount = parseMoneyNumber(modal.querySelector('#editStudentMonthlyPayment').value);
        const newPaymentType = normalizeStudentPaymentType(modal.querySelector('#editStudentPaymentType').value);
        const currentStartInput = modal.querySelector('#editStudentPaymentStartDate').value;
        const group = modal.querySelector('#editStudentGroup').value.trim();
        const status = modal.querySelector('#editStudentStatus').value;
        const newComment = modal.querySelector('#editStudentComment').value.trim();
        const password = modal.querySelector('#editStudentPassword')?.value || '';

        if (!newFullName || !teacherId) {
            showError('Barcha majburiy maydonlarni to\'ldiring!');
            return;
        }
        if (!(newPaymentAmount > 0)) {
            showError('To\'lov summasini kiriting (0 dan katta bo\'lishi kerak) — aks holda qarz/taymer ishlamaydi!');
            return;
        }
        if (password && password.trim().length < 6) {
            showError('Parol kamida 6 ta belgidan iborat bo\'lishi kerak!');
            return;
        }

        const lessons = collectLessons();
        const allBlockLessons = [];
        modal.querySelectorAll('#dayBlocksContainer .day-block').forEach(block => {
            if (block.querySelector('.day-check')?.checked) {
                allBlockLessons.push(...collectLessonsFromBlock(block, true));
            }
        });
        const totalHours = calculateTotalHours(allBlockLessons);

        const submitBtn = e.target.querySelector('[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';

        try {
            const updateData = {
                fullName: newFullName,
                email: newEmail,
                phone,
                teacherId,
                birthDate: newBirthDate,
                monthlyPayment: newPaymentAmount,
                paymentAmount: newPaymentAmount,
                paymentType: newPaymentType,
                group,
                status,
                comment: newComment,
                workingHours: totalHours
            };

            if (currentStartInput && (currentStartInput !== initialPaymentStartInput || !rawStartIso)) {
                const startIso = tashkentInputToIso(currentStartInput);
                if (startIso) updateData.paymentStartDate = startIso;
            }

            if (password && password.trim().length >= 6) {
                updateData.password = password.trim();
            }

            const studentData = await API.updateStudent(id, updateData);

            if (studentData.success) {
                if (selectedAvatarFile) {
                    await API.uploadAvatar('student', id, selectedAvatarFile);
                } else if (removeAvatarFlag) {
                    await API.deleteAvatar('student', id);
                }

                let lessonWarning = null;
                const delRes = await API.deleteStudentLessonsByStudent(id);
                if (!delRes || !delRes.success) {
                    lessonWarning = delRes?.message || 'Eski darslarni yangilashda xato';
                }

                if (!lessonWarning && lessons.length > 0) {
                    const selectedTeacher = teachersData.find(t => getTeacherId(t) === String(teacherId));
                    const defaultSubj = selectedTeacher?.subject || '';

                    const results = await Promise.all(lessons.map(lesson =>
                        API.createStudentLesson({
                            studentId: id,
                            day: lesson.day,
                            startTime: lesson.startTime,
                            endTime: lesson.endTime,
                            subject: lesson.subject || defaultSubj
                        })
                    ));
                    const failed = results.find(r => !r || !r.success);
                    if (failed) lessonWarning = failed.message || 'Dars jadvalini saqlashda xato';
                }

                modal.remove();
                if (lessonWarning) {
                    showError('O\'quvchi yangilandi, lekin dars jadvalida xato: ' + lessonWarning);
                } else if (password) {
                    showSuccess('O\'quvchi va parol yangilandi!');
                } else {
                    showSuccess('O\'quvchi yangilandi!');
                }
                await loadData(true);
            } else {
                showError(studentData.message || 'Xatolik!');
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
            }
        } catch (error) {
            console.error('❌ Student yangilash xatosi:', error);
            showError('Tarmoq xatosi!');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
        }
    });
}

function viewStudent(id) {
    window.location.href = `student-profile.html?id=${id}`;
}

async function deleteStudent(id) {
    if (!(await appConfirm('Haqiqatan ham bu o\'quvchini o\'chirmoqchimisiz?'))) return;
    try {
        const data = await API.deleteStudent(id);
        if (data.success) {
            showSuccess('O\'quvchi o\'chirildi!');
            await loadData(true);
        } else {
            showError(data.message || 'Xatolik!');
        }
    } catch (error) {
        console.error('❌ Student o\'chirish xatosi:', error);
        showError('Tarmoq xatosi!');
    }
}

function filterStudents() {
    const search = (document.getElementById('searchInput')?.value || '').toLowerCase();
    const status = document.getElementById('statusFilter')?.value || 'all';
    let filtered = studentsData;
    if (search) {
        filtered = filtered.filter(s =>
            getStudentFullName(s).toLowerCase().includes(search) ||
            getStudentEmail(s).toLowerCase().includes(search) ||
            (s.phone || '').toLowerCase().includes(search)
        );
    }
    if (status !== 'all') filtered = filtered.filter(s => (s.status || 'active') === status);
    if (debtOnlyFilter) filtered = filtered.filter(s => (Number(s.unpaidDebtCount) || 0) > 0);
    renderStudents(filtered);
}

function setupListeners() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.addEventListener('input', filterStudents);

    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) statusFilter.addEventListener('change', filterStudents);

    const debtCornerBadge = document.getElementById('studentsDebtCornerBadge');
    if (debtCornerBadge) {
        const newBadge = debtCornerBadge.cloneNode(true);
        debtCornerBadge.parentNode.replaceChild(newBadge, debtCornerBadge);
        newBadge.addEventListener('click', () => {
            debtOnlyFilter = !debtOnlyFilter;
            newBadge.classList.toggle('active-filter', debtOnlyFilter);
            filterStudents();
            const tableContainer = document.querySelector('.table-container');
            if (tableContainer) tableContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }

    const addBtn = document.getElementById('addStudentBtn');
    if (addBtn) {
        const newBtn = addBtn.cloneNode(true);
        addBtn.parentNode.replaceChild(newBtn, addBtn);
        newBtn.addEventListener('click', showAddStudentModal);
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        const newBtn = logoutBtn.cloneNode(true);
        logoutBtn.parentNode.replaceChild(newBtn, logoutBtn);
        newBtn.addEventListener('click', () => Auth.logout());
    }
}

function showError(msg) {
    const div = document.createElement('div');
    div.style.cssText = `position:fixed;top:20px;right:20px;z-index:99999;padding:14px 18px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;color:#dc2626;max-width:400px;box-shadow:0 10px 40px rgba(0,0,0,0.15);display:flex;align-items:center;gap:10px;font-size:0.85rem;`;
    div.innerHTML = `<i class="fas fa-exclamation-circle"></i><span>${escapeHtml(msg)}</span><button onclick="this.parentElement.remove()" style="margin-left:auto;background:none;border:none;color:#dc2626;cursor:pointer;font-size:1.1rem;">×</button>`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 5000);
}

function showSuccess(msg) {
    const div = document.createElement('div');
    div.style.cssText = `position:fixed;top:20px;right:20px;z-index:99999;padding:14px 18px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;color:#065f46;max-width:400px;box-shadow:0 10px 40px rgba(0,0,0,0.15);display:flex;align-items:center;gap:10px;font-size:0.85rem;`;
    div.innerHTML = `<i class="fas fa-check-circle"></i><span>${escapeHtml(msg)}</span><button onclick="this.parentElement.remove()" style="margin-left:auto;background:none;border:none;color:#065f46;cursor:pointer;font-size:1.1rem;">×</button>`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

console.log('✅ students.js yuklandi (v3.0 — To\'lov Rejasi + Jonli Taymer + Qarzlar)');
