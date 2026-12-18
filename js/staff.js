
window.showStaffEditLoading=function(link,event){
  if(link.dataset.loading)return false; link.dataset.loading='1';
  link.innerHTML='<i class="fas fa-spinner fa-spin"></i><span>Yuklanmoqda...</span>';
  const m=document.createElement('div');m.className='modal show edit-loading-modal';
  m.innerHTML='<div class="modal-content" style="max-width:720px;"><div class="modal-header"><h3><i class="fas fa-spinner fa-spin"></i> Xodimni tahrirlash</h3></div><div class="modal-body" aria-busy="true"><div class="skeleton-box skeleton-line" style="height:42px;margin-bottom:14px;"></div><div class="skeleton-box skeleton-line" style="height:42px;margin-bottom:14px;"></div><div class="skeleton-box skeleton-line" style="height:42px;margin-bottom:14px;"></div><p style="text-align:center;color:var(--text-muted);">Yuklanmoqda...</p></div></div>';
  document.body.appendChild(m); return true;
};
// ============================================================
// STAFF - XODIMLAR RO'YXATI
// ⭐ Real qarzlar, jonli 1s taymer va sahifa burchagidagi badge
// ============================================================

let staffData = [];
let totalDebtSummaryCount = 0;
let currentFilter = { search: '', position: 'all', status: 'all', debtOnly: false };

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

// Faol xodimning to'lov vaqti o'tib ketganmi
function isPaymentOverdue(s) {
    const due = Date.parse(s.nextPaymentDate || '');
    return (s.status || 'active') === 'active' && due <= Date.now();
}

// Vaqt tugagan, lekin qarz hali yozilmagan bo'lsa ham "qarz" ko'rsatiladi
function withOverdueDebt(item) {
    if (item.unpaidDebtCount === 0 && isPaymentOverdue(item)) {
        item.unpaidDebtCount = 1;
        item.unpaidDebtAmount = item.paymentAmount;
    }
    return item;
}

let lastExpireReload = 0;

function injectStaffLocalStyles() {
    if (document.getElementById('staffPayrollInlineStyles')) return;
    const style = document.createElement('style');
    style.id = 'staffPayrollInlineStyles';
    style.textContent = `
        .payroll-cell {
            display: flex;
            flex-direction: row;
            flex-wrap: nowrap;
            align-items: center;
            gap: 8px;
            white-space: nowrap;
        }
        .payroll-meta {
            font-size: 0.72rem;
            color: var(--text-muted);
            font-weight: 500;
            margin-top: 2px;
        }
        .btn-icon.pay {
            background: rgba(52, 199, 89, 0.14) !important;
            color: #16a34a !important;
            border-color: rgba(52, 199, 89, 0.4) !important;
        }
        [data-theme="dark"] .btn-icon.pay {
            color: #4ade80 !important;
        }
        .btn-icon.pay:hover {
            background: #22c55e !important;
            color: #ffffff !important;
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
            font-size: 0.9rem; outline: none; box-sizing: border-box;
        }
        .quick-pay-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 16px; }
    `;
    document.head.appendChild(style);
}

function updateStaffCornerBadge(totalDueCount) {
    if (typeof Utils !== 'undefined' && typeof Utils.injectDebtStyles === 'function') {
        Utils.injectDebtStyles();
    }
    const badgeBtn = document.getElementById('staffDebtCornerBadge');
    const countEl = document.getElementById('staffDebtBadgeCount');
    if (!badgeBtn || !countEl) return;

    const count = Math.max(0, Number(totalDueCount) || 0);
    countEl.textContent = String(count);

    if (count > 0) {
        badgeBtn.classList.add('visible');
        badgeBtn.classList.toggle('filter-active', !!currentFilter.debtOnly);
    } else {
        badgeBtn.classList.remove('visible', 'filter-active');
        currentFilter.debtOnly = false;
    }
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
    const savedTheme = localStorage.getItem('theme') || 'dark';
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
        if (staff.avatar.match(/\.(mp4|webm|mov|m4v)(\?|#|$)/i)) {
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
    // staff.html dagi boshlang'ich skeleton bilan bir xil: real stats
    // kartalari, toolbar va thead joyida qoladi (avval toolbar umuman
    // yo'q edi, stats esa har doim 4 ustun edi), skeleton faqat stat
    // qiymatlarida va tbody qatorlarida.
    style.textContent = `
        .skeleton-box { background: var(--bg-hover, #2c2c2e); border-radius: 8px; position: relative; overflow: hidden; flex-shrink: 0; }
        .skeleton-box::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent); transform: translateX(-100%); animation: shimmerStaff 1.5s infinite; }
        [data-theme="light"] .skeleton-box::after { background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent); }
        @keyframes shimmerStaff { 100% { transform: translateX(100%); } }
        .skeleton-line { height: 12px; border-radius: 6px; }
        .skeleton-circle { border-radius: 50%; }
        .skeleton-row { pointer-events: none; }
        .skeleton-name { display: flex; align-items: center; gap: 12px; }
        .skeleton-amount { display: flex; flex-direction: column; gap: 7px; }
        .skeleton-payroll { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; }
        .skeleton-actions { display: flex; gap: 4px; flex-wrap: nowrap; }
        .skeleton-actions .sk-act { width: 30px; height: 27px; }
        @media (min-width: 1501px) { .skeleton-actions .sk-act { width: 88px; } }
        @media (max-width: 768px) {
            .skeleton-name { gap: 8px; }
            .skeleton-actions .sk-act { width: 26px; height: 22px; }
        }
        .skeleton-stats-loading .stat-value { color: transparent !important; background: var(--bg-hover, #2c2c2e); border-radius: 6px; width: 52px; max-width: 100%; position: relative; overflow: hidden; }
        .skeleton-stats-loading .stat-value::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent); transform: translateX(-100%); animation: shimmerStaff 1.5s infinite; }
        [data-theme="light"] .skeleton-stats-loading .stat-value::after { background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent); }
    `;
    document.head.appendChild(style);
}

function showStaffSkeleton() {
    injectStaffSkeletonStyles();
    document.querySelector('.staff-stats')?.classList.add('skeleton-stats-loading');
    const tbody = document.getElementById('staffTableBody');
    if (!tbody) return;
    // 8 ustun = thead dagi 8 ustun; avatar .avatar-wrapper orqali real
    // o'lchamda (40/34/30px), oylik 2 qator, amallar 4 tugma.
    const row = `
        <tr class="skeleton-row" aria-hidden="true">
            <td><div class="skeleton-box skeleton-line" style="width:14px;margin:0 auto;"></div></td>
            <td><div class="skeleton-name"><span class="avatar-wrapper skeleton-box skeleton-circle"></span><div class="skeleton-box skeleton-line" style="width:124px;height:14px;"></div></div></td>
            <td><div class="skeleton-box skeleton-line" style="width:88px;"></div></td>
            <td><div class="skeleton-box skeleton-line" style="width:104px;"></div></td>
            <td><div class="skeleton-amount"><div class="skeleton-box skeleton-line" style="width:96px;height:16px;"></div><div class="skeleton-box skeleton-line" style="width:76px;"></div></div></td>
            <td><div class="skeleton-payroll"><div class="skeleton-box" style="width:84px;height:24px;border-radius:12px;"></div><div class="skeleton-box" style="width:96px;height:26px;border-radius:8px;"></div></div></td>
            <td><div class="skeleton-box" style="width:72px;height:24px;border-radius:12px;"></div></td>
            <td><div class="skeleton-actions"><div class="skeleton-box sk-act"></div><div class="skeleton-box sk-act"></div><div class="skeleton-box sk-act"></div><div class="skeleton-box sk-act"></div></div></td>
        </tr>`;
    tbody.innerHTML = row.repeat(4);
}

function hideStaffSkeleton() {
    // Faqat stat qiymatlari ochiladi; qatorlarni renderStaff darhol
    // (sinxron) almashtiradi. Toolbar/stats/jadval yashirilmagani uchun
    // display tiklash ham, salaryWarning ni yo'qotish ham yo'q.
    document.querySelector('.staff-stats')?.classList.remove('skeleton-stats-loading');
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
// XODIMLARNI YUKLASH
// ============================================================
async function loadStaff(silent = false) {
    const _seq = (loadStaff._seq = (loadStaff._seq || 0) + 1);
    injectStaffLocalStyles();
    if (typeof Utils !== 'undefined' && typeof Utils.injectDebtStyles === 'function') {
        Utils.injectDebtStyles();
    }
    if (!silent) showStaffSkeleton();

    try {
        const token = getAuthToken();
        if (!token) { window.location.href = 'index.html'; return; }

        const headers = { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' };
        const staffRes = await fetch(`${getApiBaseUrl()}/api/staff`, { headers });

        if (!staffRes.ok) {
            if (staffRes.status === 401 || staffRes.status === 403) { Auth.logout(); return; }
            throw new Error('Server xatosi: ' + staffRes.status);
        }

        const staffJson = await staffRes.json();
        if (_seq !== loadStaff._seq) return;

        if (!silent) hideStaffSkeleton();

        if (staffJson.success) {
            staffData = (staffJson.data || []).map(s => withOverdueDebt({
                ...s,
                _id: String(s._id || s.id),
                id: String(s.id || s._id),
                fullName: s.fullName || s.fullname || '',
                paymentType: s.paymentType || 'monthly_end',
                paymentAmount: Number(s.paymentAmount) || Number(s.salary || 0),
                paymentStartDate: s.paymentStartDate || null,
                nextPaymentDate: s.nextPaymentDate || null,
                unpaidDebtCount: Number(s.unpaidDebtCount) || 0,
                unpaidDebtAmount: Number(s.unpaidDebtAmount) || 0
            }));
            if (staffJson.debtSyncError) console.warn('Qarz hisoblash xatosi:', staffJson.debtSyncError);

            const summedDebts = staffData.reduce((acc, s) => acc + (s.unpaidDebtCount || 0), 0);
            totalDebtSummaryCount = Math.max(Number(staffJson.totalUnpaidDebtCount) || 0, summedDebts);

            filterAndRenderStaff();
            if (typeof Utils !== 'undefined' && typeof Utils.startCountdownLoop === 'function') {
                // Vaqt tugaganda qayta yuklash (30 soniyada ko'pi bilan 1 marta)
                Utils.startCountdownLoop(() => {
                    if (Date.now() - lastExpireReload < 30000) return;
                    lastExpireReload = Date.now();
                    loadStaff(true);
                });
            }
            if (!silent) setTimeout(() => showGlassToast('Xodimlar yuklandi'), 250);
        } else {
            showError(staffJson.message || 'Ma\'lumotlar yuklanmadi');
            staffData = [];
            totalDebtSummaryCount = 0;
            renderStaff([]);
            updateStats([]);
        }
    } catch (error) {
        console.error('❌ Staff yuklash xatosi:', error);
        if (!silent) hideStaffSkeleton();
        showError('Server bilan bog\'lanib bo\'lmadi.');
        staffData = [];
        totalDebtSummaryCount = 0;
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

    const debtors = (allStaff || []).filter(s => (s.unpaidDebtCount || 0) > 0);
    const totalCount = debtors.reduce((acc, s) => acc + (s.unpaidDebtCount || 0), 0);
    const badgeCount = Math.max(totalDebtSummaryCount, totalCount);

    updateStaffCornerBadge(badgeCount);

    if (!warningEl || !warningText) return;
    if (debtors.length > 0) {
        warningEl.classList.add('show');
        warningEl.style.display = 'flex';
        const parts = debtors.map(s =>
            `<strong>${escapeHtml(s.fullName)}</strong> (${escapeHtml(positionLabels[s.position] || s.position || '')}) — ` +
            `<span style="color:#dc2626;font-weight:700;">${s.unpaidDebtCount} ta (${formatMoney(s.unpaidDebtAmount)})</span>`
        );
        warningText.innerHTML = `<strong>Jami ${badgeCount} ta to'lanmagan to'lov:</strong> ` + parts.join(' • ');
    } else {
        warningEl.classList.remove('show');
        warningEl.style.display = 'none';
    }
}

// ============================================================
// RENDER VA JONLI TAYMER (HAR 1 SEKUNDDA)
// ============================================================
function renderStaff(staff) {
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
                        <div class="empty-sub">${currentFilter.debtOnly ? 'Qarzdor xodimlar topilmadi' : 'Yangi xodim qo\'shish uchun "Yangi xodim" tugmasini bosing'}</div>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = staff.map((s, index) => {
        const statusClass = s.status === 'active' ? 'active' : s.status === 'frozen' ? 'frozen' : 'inactive';
        const statusLabel = s.status === 'active' ? '✅ Faol' : s.status === 'frozen' ? '❄️ Muzlatilgan' : '⛔ Faol emas';

        const debtCount = Number(s.unpaidDebtCount) || 0;
        const debtAmount = Number(s.unpaidDebtAmount) || 0;
        const payAmount = Number(s.paymentAmount) || Number(s.salary || 0);
        const typeLabel = typeof Utils !== 'undefined' && Utils.formatPaymentTypeLabel
            ? Utils.formatPaymentTypeLabel(s.paymentType, 'staff')
            : (s.paymentType === 'daily' ? 'Kunlik' : s.paymentType === 'monthly_advance' ? 'Oylik (oldindan)' : 'Oylik (oy oxirida)');

        const rowBadgeHtml = debtCount > 0
            ? `<span class="row-debt-badge" title="To'lanmagan qarzlar soni"><i class="fas fa-exclamation-circle"></i> ${debtCount} ta (${formatMoney(debtAmount)})</span>`
            : `<span class="row-debt-clear"><i class="fas fa-check-circle"></i> Qarz yo'q</span>`;

        const initialCd = typeof Utils !== 'undefined' && Utils.formatCountdown
            ? Utils.formatCountdown(s.nextPaymentDate || '', s.status || 'active', 'compact').text
            : '-';

        return `
            <tr data-staff-id="${s._id}">
                <td>${index + 1}</td>
                <td>
                    <div class="staff-name-cell">
                        ${getStaffAvatarHtml(s)}
                        <div style="display:flex;flex-direction:column;gap:3px;min-width:0;">
                            <span class="staff-name-text">${escapeHtml(s.fullName || '-')}</span>
                            ${debtCount > 0 ? `<span class="row-debt-badge" style="width:fit-content;">${debtCount} ta qarz</span>` : ''}
                        </div>
                    </div>
                </td>
                <td>${escapeHtml(positionLabels[s.position] || s.position || '-')}</td>
                <td><span class="phone-text">${escapeHtml(s.phone || '-')}</span></td>
                <td>
                    <span class="salary-text">${formatMoney(payAmount)}</span>
                    <div class="payroll-meta">${escapeHtml(typeLabel)}</div>
                </td>
                <td>
                    <div class="payroll-cell">
                        ${rowBadgeHtml}
                        <span class="live-countdown-pill" data-countdown-target="${escapeHtml(s.nextPaymentDate || '')}" data-countdown-status="${escapeHtml(s.status || 'active')}" data-countdown-mode="compact">${escapeHtml(initialCd)}</span>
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
                        <a href="staff-add.html?id=${s._id}" class="btn-icon edit" title="Tahrirlash" onclick="showStaffEditLoading(this,event)">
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

// ============================================================
// TEZKOR TO'LOV MODALI
// ============================================================
window.openQuickPayModal = function(staffId) {
    const staff = staffData.find(s => s._id === staffId);
    if (!staff) return;

    document.getElementById('quickStaffPayModal')?.remove();
    const debtAmt = Number(staff.unpaidDebtAmount) || 0;
    const suggested = debtAmt > 0 ? debtAmt : (staff.paymentAmount || staff.salary || 0);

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
                    <label>Summa (so'm) ${debtAmt > 0 ? `(Qarz: ${formatMoney(debtAmt)})` : ''}</label>
                    <input type="number" id="qpAmount" value="${suggested}" min="1" required />
                </div>
                <div class="quick-pay-field">
                    <label>Oy</label>
                    <input type="month" id="qpMonth" value="${monthVal}" required />
                </div>
                <div class="quick-pay-field">
                    <label>To'lov usuli</label>
                  <select id="qpMethod">${paymentMethodOptionsHtml()}</select>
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
            if (json.warning) showError('Qarz yangilanmadi: ' + json.warning);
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
    if (currentFilter.debtOnly) {
        filtered = filtered.filter(s => (Number(s.unpaidDebtCount) || 0) > 0);
    }
    renderStaff(filtered);
    updateStats(filtered);
}

async function deleteStaff(id) {
    if (!(await appConfirm('Haqiqatan ham bu xodimni o\'chirmoqchimisiz?'))) return;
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

const tr82 = (txt) => { try { const l=(window.I18N&&I18N.currentLanguage)||localStorage.getItem('admin-language')||'uz'; return window.I18NEngine ? I18NEngine.translate(String(txt),l) : txt; } catch(e){ return txt; } };
function exportToExcel() {
    if (!staffData || staffData.length === 0) { showError('Eksport qilish uchun xodimlar mavjud emas!'); return; }
    try {
        if (typeof XLSX === 'undefined') { exportToCSV(); return; }
        const rows = staffData.map((s, i) => Object.fromEntries(Object.entries({
            '№': i + 1,
            'ID': s._id || '',
            'F.I.SH': s.fullName || '',
            'Lavozimi': positionLabels[s.position] || s.position || '',
            'Telefon': s.phone || '',
            'Summa (so\'m)': s.paymentAmount || s.salary || 0,
            'To\'lov turi': typeof Utils !== 'undefined' ? Utils.formatPaymentTypeLabel(s.paymentType, 'staff') : (s.paymentType || ''),
            'To\'lanmagan qarzlar soni': s.unpaidDebtCount || 0,
            'Qarz summasi (so\'m)': s.unpaidDebtAmount || 0,
            'Holati': s.status === 'active' ? 'Faol' : s.status === 'frozen' ? 'Muzlatilgan' : 'Faol emas',
            'Qo\'shilgan sana': s.createdAt ? formatUzDateNumeric(s.createdAt) : ''
        }).map(([k,v]) => [tr82(k), typeof v==='string' ? tr82(v) : v])));
        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, tr82('Xodimlar'));
        XLSX.writeFile(wb, tr82('xodimlar') + '_' + new Date().toISOString().split('T')[0] + '.xlsx');
        showSuccess('Excel fayl yuklandi!');
    } catch (e) {
        exportToCSV();
    }
}

function exportToCSV() {
    if (!staffData || staffData.length === 0) return;
    const headers = ['№', 'ID', 'F.I.SH', 'Lavozimi', 'Telefon', 'Maosh', 'Qarzlar soni', 'Qarz summasi', 'Holati'].map(tr82);
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    let csv = headers.map(esc).join(',') + '\n';
    staffData.forEach((s, i) => {
        csv += [i + 1, s._id || '', s.fullName || '', positionLabels[s.position] || s.position || '', s.phone || '', s.paymentAmount || s.salary || 0, s.unpaidDebtCount || 0, s.unpaidDebtAmount || 0, s.status || ''].map(esc).join(',') + '\n';
    });
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = tr82('xodimlar') + '_' + new Date().toISOString().split('T')[0] + '.csv';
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
    document.getElementById('staffDebtCornerBadge')?.addEventListener('click', function() {
        currentFilter.debtOnly = !currentFilter.debtOnly;
        filterAndRenderStaff();
    });
    document.getElementById('exportBtn')?.addEventListener('click', exportToExcel);
    document.getElementById('logoutBtn')?.addEventListener('click', async function() {
        if (await appConfirm('Haqiqatan ham chiqmoqchimisiz?')) Auth.logout();
    });

    setupKeyboardShortcuts();
    loadStaff();
});
