// ============================================================
// STAFF - XODIMLAR RO'YXATI (v4.0)
// ⭐ Sekundigacha jonli countdown, Sidebar burchak badge
// ⭐ Tezkor "To'lash" modali, Qarz va Sikl hisoblagichi (UTC+5)
// ============================================================

let staffData = [];
let staffPaymentsMap = {};
let currentFilter = { search: '', position: 'all', status: 'all' };
let countdownInterval = null;
let lastBadgeCount = null;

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

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatMoney(amount) {
    if (!amount && amount !== 0) return '0 so\'m';
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return '0 so\'m';
    return Math.round(num).toLocaleString('uz-UZ') + ' so\'m';
}

// ============================================================
// TO'LOV SIKLI VA TAYMER HISOBLAGICHI (Asia/Tashkent UTC+5)
// ============================================================
function addMonthsTashkent(baseMs, monthsToAdd) {
    const t = new Date(baseMs + TASHKENT_OFFSET_MS);
    const y = t.getUTCFullYear();
    const m = t.getUTCMonth();
    const d = t.getUTCDate();
    const hh = t.getUTCHours();
    const mm = t.getUTCMinutes();
    const ss = t.getUTCSeconds();

    const totalMonths = m + monthsToAdd;
    const ny = y + Math.floor(totalMonths / 12);
    const nm = ((totalMonths % 12) + 12) % 12;
    const lastDay = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
    const nd = Math.min(d, lastDay);

    return Date.UTC(ny, nm, nd, hh, mm, ss) - TASHKENT_OFFSET_MS;
}

function calculateStaffCycle(staff, payments = [], nowMs = Date.now()) {
    if (window.PayrollEngine && typeof window.PayrollEngine.calculateCycleStatus === 'function') {
        return window.PayrollEngine.calculateCycleStatus(staff, payments, nowMs);
    }

    const status = (staff.status || 'active').toLowerCase();
    const salaryType = (staff.salaryType || staff.salarytype || 'monthly').toLowerCase() === 'daily' ? 'daily' : 'monthly';
    const paymentTiming = (staff.paymentTiming || staff.paymenttiming || 'end').toLowerCase() === 'advance' ? 'advance' : 'end';
    const periodAmount = Number(staff.salary || 0) || 0;

    if (status === 'frozen' || status === 'inactive' || periodAmount <= 0) {
        return {
            salaryType, paymentTiming, periodAmount,
            dueCount: 0, totalDebt: 0, totalPaid: 0,
            nextDueAt: null, msUntilNextDue: null, isStarted: false
        };
    }

    const startRaw = staff.workStartDate || staff.workstartdate || staff.createdAt || staff.createdat;
    let startMs = startRaw ? new Date(startRaw).getTime() : nowMs;
    if (isNaN(startMs)) startMs = nowMs;

    const getBoundary = (k) => salaryType === 'daily'
        ? startMs + k * 86400000
        : addMonthsTashkent(startMs, k);

    const paidTotal = payments && payments.length > 0
        ? payments.filter(p => (p.status || '') === 'paid').reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
        : (Number(staff.paidAmount ?? staff.paidamount ?? 0) || 0);

    if (nowMs < startMs) {
        const firstDueAt = paymentTiming === 'advance' ? startMs : getBoundary(1);
        return {
            salaryType, paymentTiming, periodAmount,
            dueCount: 0, totalDebt: 0, totalPaid: paidTotal,
            nextDueAt: firstDueAt,
            msUntilNextDue: Math.max(0, firstDueAt - nowMs),
            isStarted: false
        };
    }

    let completedCycles = 0;
    while (getBoundary(completedCycles + 1) <= nowMs && completedCycles < 1200) {
        completedCycles++;
    }

    const duePeriods = paymentTiming === 'advance' ? completedCycles + 1 : completedCycles;

    let remainingPaid = paidTotal;
    let dueCount = 0;
    for (let i = 0; i < duePeriods; i++) {
        const allocated = Math.min(periodAmount, Math.max(0, remainingPaid));
        remainingPaid -= allocated;
        if (periodAmount - allocated > 0) dueCount++;
    }

    const totalDebt = Math.max(0, duePeriods * periodAmount - paidTotal);

    // Keyingi to'lanishi kerak bo'lgan vaqt (oldindan ortiqcha to'langan bo'lsa ham hisoblaydi)
    let nextCycleIndex = completedCycles + 1;
    while (nextCycleIndex < 1200) {
        const requiredByThen = (paymentTiming === 'advance' ? nextCycleIndex + 1 : nextCycleIndex) * periodAmount;
        if (requiredByThen > paidTotal) break;
        nextCycleIndex++;
    }
    const nextDueAt = getBoundary(nextCycleIndex);

    return {
        salaryType,
        paymentTiming,
        periodAmount,
        dueCount,
        totalDebt,
        totalPaid: paidTotal,
        nextDueAt,
        msUntilNextDue: Math.max(0, nextDueAt - nowMs),
        isStarted: true
    };
}

function formatCountdown(ms) {
    if (ms === null || ms === undefined) return 'To\'xtatilgan';
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (days > 0) return `${days} kun ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
    return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

// ============================================================
// STIL VA SIDEBAR BURCHAK BADGE
// ============================================================
function injectPayrollStyles() {
    if (document.getElementById('staffPayrollInlineStyles')) return;
    const style = document.createElement('style');
    style.id = 'staffPayrollInlineStyles';
    style.textContent = `
        .sidebar-nav .nav-link { position: relative; }
        .nav-due-badge {
            position: absolute;
            top: 4px;
            right: 6px;
            min-width: 19px;
            height: 19px;
            padding: 0 5px;
            border-radius: 999px;
            background: #ff3b30;
            color: #ffffff;
            font-size: 11px;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            line-height: 1;
            box-shadow: 0 2px 6px rgba(255, 59, 48, 0.45);
            z-index: 3;
            pointer-events: none;
        }
        .payroll-cell {
            display: flex;
            flex-direction: column;
            gap: 4px;
            min-width: 150px;
        }
        .payroll-meta {
            font-size: 0.72rem;
            color: var(--text-muted);
            font-weight: 500;
        }
        .payroll-timer {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            font-family: 'SF Mono', 'Consolas', monospace;
            font-size: 0.78rem;
            font-weight: 600;
            color: var(--text-primary);
        }
        .payroll-due-pill {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            width: fit-content;
            padding: 2px 8px;
            border-radius: 999px;
            font-size: 0.7rem;
            font-weight: 700;
            background: rgba(255, 59, 48, 0.14);
            color: #ff3b30;
            border: 1px solid rgba(255, 59, 48, 0.35);
        }
        .payroll-ok-pill {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            width: fit-content;
            padding: 2px 8px;
            border-radius: 999px;
            font-size: 0.7rem;
            font-weight: 600;
            background: rgba(52, 199, 89, 0.12);
            color: #34c759;
        }
        .btn-icon.pay {
            background: rgba(52, 199, 89, 0.14);
            color: #28a745;
            border: 1px solid rgba(52, 199, 89, 0.35);
        }
        .btn-icon.pay:hover {
            background: #28a745;
            color: #fff;
        }
        .quick-pay-backdrop {
            position: fixed; inset: 0; z-index: 100001;
            background: rgba(0,0,0,0.55);
            backdrop-filter: blur(6px);
            display: flex; align-items: center; justify-content: center;
            padding: 16px;
        }
        .quick-pay-modal {
            width: 100%; max-width: 440px;
            background: var(--bg-card, #1c1c1e);
            border: 1px solid var(--border-color, rgba(255,255,255,0.12));
            border-radius: 14px;
            padding: 22px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.35);
            color: var(--text-primary, #fff);
        }
        .quick-pay-modal h3 { margin: 0 0 14px; font-size: 1.05rem; display: flex; align-items: center; gap: 8px; }
        .quick-pay-field { margin-bottom: 12px; display: flex; flex-direction: column; gap: 6px; }
        .quick-pay-field label { font-size: 0.8rem; color: var(--text-muted); font-weight: 600; }
        .quick-pay-field input, .quick-pay-field select {
            width: 100%; padding: 10px 12px; border-radius: 8px;
            border: 1px solid var(--border-color);
            background: var(--input-bg, var(--bg-hover));
            color: var(--text-primary);
            font-size: 0.9rem; outline: none;
        }
        .quick-pay-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 16px; }
    `;
    document.head.appendChild(style);
}

function updateStaffSidebarBadge(totalDueCount) {
    injectPayrollStyles();
    const link = document.querySelector('.sidebar-nav a.nav-link[href*="staff.html"]');
    if (!link) return;

    let badge = link.querySelector('.nav-due-badge[data-nav-due="staff"]');
    if (!badge) {
        badge = document.createElement('span');
        badge.className = 'nav-due-badge';
        badge.setAttribute('data-nav-due', 'staff');
        link.appendChild(badge); // <span data-i18n> tashqarisida!
    }

    if (totalDueCount > 0) {
        badge.textContent = totalDueCount > 99 ? '99+' : String(totalDueCount);
        badge.style.display = 'inline-flex';
    } else {
        badge.style.display = 'none';
    }
}

function ensurePayrollTableColumn() {
    const headRow = document.querySelector('.staff-table thead tr');
    if (!headRow) return;
    if (headRow.querySelector('th[data-col="payroll"]')) return;

    const th = document.createElement('th');
    th.setAttribute('data-col', 'payroll');
    th.innerHTML = `
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        To'lov / Taymer
    `;
    // 5-ustun ("Oylik") dan keyin, "Holat" dan oldin qo'yamiz (Lavozim cells[2] bo'lib qolishi uchun!)
    const holatTh = headRow.children[5];
    if (holatTh) headRow.insertBefore(th, holatTh);
    else headRow.appendChild(th);
}

// ============================================================
// THEME
// ============================================================
function toggleTheme() {
    const html = document.documentElement;
    const newTheme = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
}

function loadTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
}

const positionLabels = {
    tozalovchi: 'Tozalovchi', tamirlovchi: 'Tamirlovchi', haydovchi: 'Haydovchi',
    oshpaz: 'Oshpaz', farrosh: 'Farrosh', qorovul: 'Qorovul',
    ofitsiant: 'Ofitsiant', administrator: 'Administrator', buxgalter: 'Buxgalter',
    kotib: 'Kotib', menejer: 'Menejer', xodim: 'Xodim',
    mutaxassis: 'Mutaxassis', yordamchi: 'Yordamchi'
};

function getStaffAvatarHtml(staff) {
    const initial = (staff.fullName || 'A').charAt(0).toUpperCase();
    if (staff.avatar && staff.avatar.trim() !== '') {
        if (staff.avatar.match(/\.(mp4|webm)$/i)) {
            return `<span class="avatar-wrapper"><video src="${staff.avatar}" autoplay loop muted playsinline onended="this.play()" class="list-avatar" style="width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid var(--g-card-border);"></video></span>`;
        }
        return `<span class="avatar-wrapper"><img src="${staff.avatar}" class="list-avatar" alt="${escapeHtml(staff.fullName)}" loading="lazy" onerror="handleAvatarError(this, '${initial.replace(/'/g, "\\'")}')" /></span>`;
    }
    return `<span class="avatar-wrapper"><span class="list-avatar-initials">${initial}</span></span>`;
}

window.handleAvatarError = function(imgEl, initial) {
    const wrapper = imgEl.closest('.avatar-wrapper');
    if (!wrapper) { imgEl.remove(); return; }
    wrapper.innerHTML = `<span class="list-avatar-initials">${initial}</span>`;
};

// ============================================================
// SKELETON VA GLASS TOAST
// ============================================================
function injectStaffSkeletonStyles() {
    if (document.getElementById('staffSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'staffSkeletonStyles';
    style.textContent = `
        .skeleton-box { background: var(--bg-hover, #2c2c2e); border-radius: 8px; position: relative; overflow: hidden; }
        .skeleton-box::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent); transform: translateX(-100%); animation: shimmerStaff 1.5s infinite; }
        [data-theme="light"] .skeleton-box::after { background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent); }
        @keyframes shimmerStaff { 100% { transform: translateX(100%); } }
        .skeleton-stat-card { height: 80px; border-radius: 12px; display: flex; padding: 16px; align-items: center; gap: 16px; border: 1px solid var(--border-color); }
        .skeleton-circle { width: 40px; height: 40px; border-radius: 50%; flex-shrink: 0; }
        .skeleton-line { height: 12px; border-radius: 6px; margin-bottom: 8px; }
        .skeleton-table-row { display: flex; gap: 16px; align-items: center; padding: 12px 16px; border-bottom: 1px solid var(--g-cell-border); }
    `;
    document.head.appendChild(style);
}

function showStaffSkeleton() {
    injectStaffSkeletonStyles();
    const container = document.querySelector('.staff-container');
    if (!container) return;

    ['.staff-stats', '.staff-toolbar', '.staff-table-wrapper', '#salaryWarning'].forEach(sel => {
        const el = document.querySelector(sel);
        if (el) el.style.display = 'none';
    });
    if (document.getElementById('staffSkeleton')) return;

    const skeleton = document.createElement('div');
    skeleton.id = 'staffSkeleton';
    skeleton.style.cssText = 'width: 100%;';

    let statCards = '';
    for (let i = 0; i < 4; i++) {
        statCards += `<div class="skeleton-stat-card"><div class="skeleton-box skeleton-circle"></div><div style="flex:1;"><div class="skeleton-box skeleton-line" style="width:40%;"></div><div class="skeleton-box skeleton-line" style="width:60%;height:18px;"></div></div></div>`;
    }
    let tableRows = '';
    for (let i = 0; i < 5; i++) {
        tableRows += `<div class="skeleton-table-row"><div class="skeleton-box skeleton-circle" style="width:30px;height:30px;"></div><div class="skeleton-box skeleton-line" style="width:20%;"></div><div class="skeleton-box skeleton-line" style="width:15%;"></div><div class="skeleton-box skeleton-line" style="width:15%;"></div><div class="skeleton-box skeleton-line" style="width:10%;margin-left:auto;"></div></div>`;
    }
    skeleton.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:20px;">${statCards}</div>
        <div style="border:1px solid var(--g-card-border);border-radius:12px;overflow:hidden;background:var(--g-card-bg);">${tableRows}</div>
    `;
    container.appendChild(skeleton);
}

function hideStaffSkeleton() {
    document.getElementById('staffSkeleton')?.remove();
    const stats = document.querySelector('.staff-stats');
    const toolbar = document.querySelector('.staff-toolbar');
    const tableWrapper = document.querySelector('.staff-table-wrapper');
    if (stats) stats.style.display = 'grid';
    if (toolbar) toolbar.style.display = 'flex';
    if (tableWrapper) tableWrapper.style.display = 'block';
}

function showGlassToast(message) {
    document.querySelector('.glass-toast')?.remove();
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const toast = document.createElement('div');
    toast.className = 'glass-toast';
    toast.style.cssText = `
        position: fixed; top: 85px; left: 50%; transform: translateX(-50%) translateY(-20px);
        z-index: 100000; padding: 12px 24px;
        background: ${isDark ? 'rgba(30, 30, 35, 0.6)' : 'rgba(255, 255, 255, 0.6)'};
        backdrop-filter: blur(16px) saturate(180%);
        border: 1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.4)'};
        border-radius: 30px; box-shadow: 0 8px 32px rgba(0,0,0,0.15);
        color: var(--text-primary); font-size: 0.9rem; font-weight: 600;
        display: flex; align-items: center; gap: 10px; opacity: 0;
        transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    `;
    toast.innerHTML = `<i class="fas fa-check-circle" style="color: #34c759; font-size: 1.2rem;"></i> <span>${escapeHtml(message)}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '1'; toast.style.transform = 'translateX(-50%) translateY(0)'; }, 50);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(-50%) translateY(-20px)'; setTimeout(() => toast.remove(), 400); }, 3000);
}

// ============================================================
// STAFF VA TO'LOVLARNI YUKLASH
// ============================================================
async function loadStaff(silent = false) {
    if (!silent) showStaffSkeleton();

    try {
        const token = getAuthToken();
        if (!token) { window.location.href = 'index.html'; return; }

        const headers = { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' };
        const [staffRes, payRes] = await Promise.all([
            fetch(`${getApiBaseUrl()}/api/staff`, { headers }),
            fetch(`${getApiBaseUrl()}/api/staff-payments?limit=1000`, { headers }).catch(() => null)
        ]);

        if (!staffRes.ok) {
            if (staffRes.status === 401 || staffRes.status === 403) { Auth.logout(); return; }
            throw new Error('Server xatosi: ' + staffRes.status);
        }

        const staffJson = await staffRes.json();
        staffPaymentsMap = {};

        if (payRes && payRes.ok) {
            const payJson = await payRes.json();
            if (payJson.success && Array.isArray(payJson.data)) {
                payJson.data.forEach(p => {
                    const sid = String(p.staffId || p.staffid || p.staff_id || '');
                    if (!sid) return;
                    if (!staffPaymentsMap[sid]) staffPaymentsMap[sid] = [];
                    staffPaymentsMap[sid].push(p);
                });
            }
        }

        if (!silent) hideStaffSkeleton();
        ensurePayrollTableColumn();

        if (staffJson.success) {
            staffData = (staffJson.data || []).map(s => ({
                ...s,
                _id: String(s._id || s.id),
                id: String(s.id || s._id),
                fullName: s.fullName || s.fullname || ''
            }));
            filterAndRenderStaff();
            startStaffCountdownTicker();
            window.dispatchEvent(new CustomEvent('crm:payroll-updated'));
            if (!silent) setTimeout(() => showGlassToast('Xodimlar yuklandi'), 250);
        } else {
            showError(staffJson.message || 'Ma\'lumotlar yuklanmadi');
            staffData = [];
            renderStaff([]);
            updateStats([]);
        }
    } catch (error) {
        console.error('❌ Staff yuklash xatosi:', error);
        if (!silent) hideStaffSkeleton();
        showError('Server bilan bog\'lanib bo\'lmadi.');
        staffData = [];
        renderStaff([]);
        updateStats([]);
    }
}

// ============================================================
// STATISTIKA VA OGOHLANTIRISH
// ============================================================
function updateStats(staff) {
    const total = staff.length;
    const active = staff.filter(s => s.status === 'active').length;
    const inactive = staff.filter(s => s.status === 'inactive').length;
    const frozen = staff.filter(s => s.status === 'frozen').length;

    const totalEl = document.getElementById('totalStaff');
    const activeEl = document.getElementById('activeStaff');
    const inactiveEl = document.getElementById('inactiveStaff');
    const frozenEl = document.getElementById('frozenStaff');

    if (totalEl) totalEl.textContent = total;
    if (activeEl) activeEl.textContent = active;
    if (inactiveEl) inactiveEl.textContent = inactive;
    if (frozenEl) frozenEl.textContent = frozen;

    checkSalaryWarnings(staffData);
}

function checkSalaryWarnings(allStaff) {
    const warningEl = document.getElementById('salaryWarning');
    const warningText = document.getElementById('salaryWarningText');

    let totalDueBadges = 0;
    const warnings = [];
    const nowMs = Date.now();

    allStaff.forEach(s => {
        const cycle = calculateStaffCycle(s, staffPaymentsMap[s._id] || [], nowMs);
        totalDueBadges += cycle.dueCount;
        if (s.status === 'active' && cycle.dueCount > 0) {
            warnings.push({
                name: s.fullName,
                position: s.position,
                dueCount: cycle.dueCount,
                debt: cycle.totalDebt
            });
        }
    });

    lastBadgeCount = totalDueBadges;
    updateStaffSidebarBadge(totalDueBadges);

    if (!warningEl || !warningText) return;
    if (warnings.length > 0) {
        warningEl.classList.add('show');
        warningEl.style.display = 'flex';
        let html = `<i class="fas fa-exclamation-triangle"></i> <span><strong>${totalDueBadges} ta to'lov vaqti keldi:</strong> `;
        html += warnings.map(w =>
            `<strong>${escapeHtml(w.name)}</strong> (${escapeHtml(positionLabels[w.position] || w.position)}) — ` +
            `<span style="color:#ff3b30;font-weight:700;">${w.dueCount} ta (${formatMoney(w.debt)})</span>`
        ).join(' • ');
        html += '</span>';
        warningText.innerHTML = html;
    } else {
        warningEl.classList.remove('show');
        warningEl.style.display = 'none';
    }
}

// ============================================================
// RENDER VA JONLI TAYMER (HAR 1 SEKUNDDA)
// ============================================================
function renderStaff(staff) {
    ensurePayrollTableColumn();
    const tbody = document.getElementById('staffTableBody');
    if (!tbody) return;

    if (!staff || staff.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8">
                    <div class="empty-state-wrapper">
                        <svg class="empty-icon" viewBox="0 0 24 24">
                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                            <circle cx="9" cy="7" r="4"/>
                            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                        </svg>
                        <div class="empty-title">Xodimlar topilmadi</div>
                        <div class="empty-sub">Yangi xodim qo'shish uchun "Yangi xodim" tugmasini bosing</div>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    const nowMs = Date.now();
    tbody.innerHTML = staff.map((s, index) => {
        const statusClass = s.status === 'active' ? 'active' : s.status === 'frozen' ? 'frozen' : 'inactive';
        const statusLabel = s.status === 'active' ? '✅ Faol' : s.status === 'frozen' ? '❄️ Muzlatilgan' : '⛔ Faol emas';
        const cycle = calculateStaffCycle(s, staffPaymentsMap[s._id] || [], nowMs);
        const typeLabel = cycle.salaryType === 'daily' ? 'Kunlik' : 'Oylik';
        const timingLabel = cycle.paymentTiming === 'advance' ? 'Oldidan' : 'Oxirida';

        const dueHtml = cycle.dueCount > 0
            ? `<span class="payroll-due-pill" data-staff-due="${s._id}">⚠️ ${cycle.dueCount} ta (${formatMoney(cycle.totalDebt)})</span>`
            : `<span class="payroll-ok-pill" data-staff-due="${s._id}">✅ Qarz yo'q</span>`;

        return `
            <tr data-staff-id="${s._id}">
                <td>${index + 1}</td>
                <td>
                    <div class="staff-name-cell">
                        ${getStaffAvatarHtml(s)}
                        <span class="staff-name-text">${escapeHtml(s.fullName || '-')}</span>
                    </div>
                </td>
                <td>${escapeHtml(positionLabels[s.position] || s.position || '-')}</td>
                <td><span class="phone-text">${escapeHtml(s.phone || '-')}</span></td>
                <td>
                    <span class="salary-text">${formatMoney(s.salary || 0)}</span>
                    <div class="payroll-meta">${typeLabel} · ${timingLabel}</div>
                </td>
                <td>
                    <div class="payroll-cell">
                        ${dueHtml}
                        <span class="payroll-timer" data-staff-countdown="${s._id}">
                            <i class="fas fa-stopwatch"></i>
                            <span>${formatCountdown(cycle.msUntilNextDue)}</span>
                        </span>
                    </div>
                </td>
                <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
                <td>
                    <div class="actions-cell">
                        <button type="button" class="btn-icon pay" onclick="openQuickPayModal('${s._id}')" title="To'lov qilish">
                            <i class="fas fa-money-bill-wave"></i>
                            <span>To'lash</span>
                        </button>
                        <a href="staff-profile.html?id=${s._id}" class="btn-icon view" title="Ko'rish">
                            <svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                            <span>Ko'rish</span>
                        </a>
                        <a href="staff-add.html?id=${s._id}" class="btn-icon edit" title="Tahrirlash">
                            <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                            <span>Tahrirlash</span>
                        </a>
                        <button class="btn-icon delete" onclick="deleteStaff('${s._id}')" title="O'chirish">
                            <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                            <span>O'chirish</span>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    if (window.MediaLoop) MediaLoop.scan(tbody);
}

function startStaffCountdownTicker() {
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(() => {
        const nowMs = Date.now();
        let totalDue = 0;

        staffData.forEach(s => {
            const cycle = calculateStaffCycle(s, staffPaymentsMap[s._id] || [], nowMs);
            totalDue += cycle.dueCount;

            const timerEl = document.querySelector(`[data-staff-countdown="${s._id}"] span`);
            if (timerEl) timerEl.textContent = formatCountdown(cycle.msUntilNextDue);

            const dueEl = document.querySelector(`[data-staff-due="${s._id}"]`);
            if (dueEl) {
                if (cycle.dueCount > 0) {
                    dueEl.className = 'payroll-due-pill';
                    dueEl.textContent = `⚠️ ${cycle.dueCount} ta (${formatMoney(cycle.totalDebt)})`;
                } else {
                    dueEl.className = 'payroll-ok-pill';
                    dueEl.textContent = `✅ Qarz yo'q`;
                }
            }
        });

        if (totalDue !== lastBadgeCount) {
            checkSalaryWarnings(staffData);
            window.dispatchEvent(new CustomEvent('crm:payroll-updated'));
        }
    }, 1000);
}

// ============================================================
// TEZKOR TO'LOV MODALI
// ============================================================
window.openQuickPayModal = function(staffId) {
    const staff = staffData.find(s => s._id === staffId);
    if (!staff) return;

    document.getElementById('quickStaffPayModal')?.remove();
    const cycle = calculateStaffCycle(staff, staffPaymentsMap[staffId] || [], Date.now());
    const suggested = cycle.totalDebt > 0 ? cycle.totalDebt : (staff.salary || 0);

    const nowTashkent = new Date(Date.now() + TASHKENT_OFFSET_MS);
    const pad = (n) => String(n).padStart(2, '0');
    const monthVal = `${nowTashkent.getUTCFullYear()}-${pad(nowTashkent.getUTCMonth() + 1)}`;

    const backdrop = document.createElement('div');
    backdrop.id = 'quickStaffPayModal';
    backdrop.className = 'quick-pay-backdrop';
    backdrop.innerHTML = `
        <div class="quick-pay-modal">
            <h3><i class="fas fa-money-bill-wave" style="color:#34c759;"></i> ${escapeHtml(staff.fullName)} — To'lov</h3>
            <form id="quickPayForm">
                <div class="quick-pay-field">
                    <label>Summa (so'm) ${cycle.totalDebt > 0 ? `(Qarz: ${formatMoney(cycle.totalDebt)})` : ''}</label>
                    <input type="number" id="qpAmount" value="${suggested}" min="1" required />
                </div>
                <div class="quick-pay-field">
                    <label>Oy</label>
                    <input type="month" id="qpMonth" value="${monthVal}" required />
                </div>
                <div class="quick-pay-field">
                    <label>To'lov usuli</label>
                    <select id="qpMethod">
                        <option value="cash">Naqd pul</option>
                        <option value="click">Click</option>
                        <option value="payme">Payme</option>
                        <option value="uzum">Uzum</option>
                        <option value="uzcard">Uzcard</option>
                        <option value="humo">Humo</option>
                        <option value="paynet">Paynet</option>
                        <option value="other">Boshqa</option>
                    </select>
                </div>
                <div class="quick-pay-field">
                    <label>Izoh (ixtiyoriy)</label>
                    <input type="text" id="qpNote" placeholder="Masalan: Oylik/kunlik to'lov" />
                </div>
                <div class="quick-pay-actions">
                    <button type="button" class="btn-secondary" onclick="document.getElementById('quickStaffPayModal').remove()">Bekor qilish</button>
                    <button type="submit" class="btn-primary" id="qpSubmitBtn"><i class="fas fa-check"></i> To'lash</button>
                </div>
            </form>
        </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
    document.getElementById('quickPayForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('qpSubmitBtn');
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';

        try {
            const res = await fetch(`${getApiBaseUrl()}/api/staff/${staffId}/payments`, {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + getAuthToken(), 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: parseFloat(document.getElementById('qpAmount').value),
                    month: document.getElementById('qpMonth').value,
                    paymentMethod: document.getElementById('qpMethod').value,
                    note: document.getElementById('qpNote').value.trim(),
                    status: 'paid',
                    paidAt: new Date().toISOString()
                })
            });
            const json = await res.json();
            if (!json.success) throw new Error(json.message || 'Xatolik!');

            backdrop.remove();
            showSuccess('To\'lov muvaffaqiyatli saqlandi!');
            await loadStaff(true);
        } catch (err) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-check"></i> To\'lash';
            showError(err.message || 'Server xatosi!');
        }
    });
};

// ============================================================
// FILTR, O'CHIRISH, EKSPORT VA QISQA KLAVISHLAR
// ============================================================
function filterAndRenderStaff() {
    let filtered = staffData;
    if (currentFilter.search) {
        const q = currentFilter.search.toLowerCase();
        filtered = filtered.filter(s =>
            s.fullName?.toLowerCase().includes(q) ||
            s.position?.toLowerCase().includes(q) ||
            s.phone?.includes(q) ||
            (s._id && s._id.toString().toLowerCase().includes(q))
        );
    }
    if (currentFilter.position !== 'all') {
        filtered = filtered.filter(s => s.position === currentFilter.position);
    }
    if (currentFilter.status !== 'all') {
        filtered = filtered.filter(s => s.status === currentFilter.status);
    }
    renderStaff(filtered);
    updateStats(filtered);
}

async function deleteStaff(id) {
    if (!confirm('Haqiqatan ham bu xodimni o\'chirmoqchimisiz?')) return;
    try {
        const response = await fetch(`${getApiBaseUrl()}/api/staff/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': 'Bearer ' + getAuthToken() }
        });
        const result = await response.json();
        if (result.success) {
            showSuccess('Xodim o\'chirildi!');
            await loadStaff(true);
        } else {
            showError(result.message || 'Xatolik yuz berdi!');
        }
    } catch (error) {
        showError('Server xatosi! Qayta urinib ko\'ring.');
    }
}

function exportToExcel() {
    if (!staffData || staffData.length === 0) { showError('Eksport qilish uchun xodimlar mavjud emas!'); return; }
    try {
        if (typeof XLSX === 'undefined') { exportToCSV(); return; }
        const rows = staffData.map((s, i) => {
            const cycle = calculateStaffCycle(s, staffPaymentsMap[s._id] || [], Date.now());
            return {
                '№': i + 1,
                'ID': s._id || '',
                'F.I.SH': s.fullName || '',
                'Lavozimi': positionLabels[s.position] || s.position || '',
                'Telefon': s.phone || '',
                'Maosh (so\'m)': s.salary || 0,
                'Rejim': `${cycle.salaryType === 'daily' ? 'Kunlik' : 'Oylik'} / ${cycle.paymentTiming === 'advance' ? 'Oldidan' : 'Oxirida'}`,
                'Qarz (so\'m)': cycle.totalDebt,
                'Holati': s.status === 'active' ? 'Faol' : s.status === 'frozen' ? 'Muzlatilgan' : 'Faol emas',
                'Qo\'shilgan sana': s.createdAt ? new Date(s.createdAt).toLocaleDateString('uz-UZ') : ''
            };
        });
        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Xodimlar');
        XLSX.writeFile(wb, 'xodimlar_' + new Date().toISOString().split('T')[0] + '.xlsx');
        showSuccess('Excel fayl yuklandi!');
    } catch (e) {
        exportToCSV();
    }
}

function exportToCSV() {
    if (!staffData || staffData.length === 0) return;
    const headers = ['№', 'ID', 'F.I.SH', 'Lavozimi', 'Telefon', 'Maosh', 'Holati'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    let csv = headers.map(esc).join(',') + '\n';
    staffData.forEach((s, i) => {
        csv += [i + 1, s._id || '', s.fullName || '', positionLabels[s.position] || s.position || '', s.phone || '', s.salary || 0, s.status || ''].map(esc).join(',') + '\n';
    });
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'xodimlar_' + new Date().toISOString().split('T')[0] + '.csv';
    link.click();
    URL.revokeObjectURL(link.href);
}

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        const searchInput = document.getElementById('searchInput');
        if (!searchInput) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault(); e.stopPropagation();
            searchInput.focus(); searchInput.select();
        } else if (e.key === 'Escape' && document.activeElement === searchInput) {
            e.preventDefault(); searchInput.blur();
        }
    }, true);
}

function showError(msg) {
    const div = document.createElement('div');
    div.style.cssText = 'position:fixed;top:20px;right:20px;z-index:99999;padding:14px 18px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;color:#dc2626;max-width:400px;box-shadow:0 10px 40px rgba(0,0,0,0.1);display:flex;align-items:center;gap:10px;font-size:0.85rem;';
    div.innerHTML = `<i class="fas fa-exclamation-circle"></i><span>${escapeHtml(msg)}</span><button onclick="this.parentElement.remove()" style="margin-left:auto;background:none;border:none;color:#dc2626;cursor:pointer;font-size:1.1rem;">×</button>`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 5000);
}

function showSuccess(msg) {
    const div = document.createElement('div');
    div.style.cssText = 'position:fixed;top:20px;right:20px;z-index:99999;padding:14px 18px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;color:#065f46;max-width:400px;box-shadow:0 10px 40px rgba(0,0,0,0.1);display:flex;align-items:center;gap:10px;font-size:0.85rem;';
    div.innerHTML = `<i class="fas fa-check-circle"></i><span>${escapeHtml(msg)}</span><button onclick="this.parentElement.remove()" style="margin-left:auto;background:none;border:none;color:#065f46;cursor:pointer;font-size:1.1rem;">×</button>`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

// ============================================================
// SAHIFA YUKLANGANDA
// ============================================================
document.addEventListener('DOMContentLoaded', function() {
    if (!getAuthToken()) { window.location.href = 'index.html'; return; }

    const user = Auth.getUser();
    if (user) {
        const userNameEl = document.getElementById('userName');
        const userInitialEl = document.getElementById('userInitial');
        if (userNameEl) userNameEl.textContent = user.fullName || 'Admin';
        if (userInitialEl) userInitialEl.textContent = Auth.getUserInitial();
    }

    loadTheme();

    document.getElementById('searchInput')?.addEventListener('input', function() {
        currentFilter.search = this.value.toLowerCase();
        filterAndRenderStaff();
    });
    document.getElementById('positionFilter')?.addEventListener('change', function() {
        currentFilter.position = this.value;
        filterAndRenderStaff();
    });
    document.getElementById('statusFilter')?.addEventListener('change', function() {
        currentFilter.status = this.value;
        filterAndRenderStaff();
    });
    document.getElementById('exportBtn')?.addEventListener('click', exportToExcel);
    document.getElementById('logoutBtn')?.addEventListener('click', function() {
        if (confirm('Haqiqatan ham chiqmoqchimisiz?')) Auth.logout();
    });

    setupKeyboardShortcuts();
    loadStaff();
});
