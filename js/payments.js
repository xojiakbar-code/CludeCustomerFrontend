// ============================================================
// PAYMENTS - ADMIN CUSTOMER (TO'LIQ v3.0 — QARZLAR VA TO'LOV REJASI BILAN)
// ⭐ "To'liq" tugmasi (paymentAmount / profil narxi / maoshini API dan olib to'ldirish)
// ⭐ Qarzlar integratsiyasi: selectda qarz soni, modalda qarz ogohlantirishi va "Qarzni to'ldirish"
// ⭐ To'lov "To'langan" bo'lsa, backend eng eski qarzdan boshlab avtomatik yopadi
// ⭐ Aniq pul hisob-kitobi (tiyin asosida, float xatosiz)
// ⭐ "Kutilmoqda" holatida rejalashtirilgan sana/vaqt/yil va tezkor tugmalar (scheduled-quick-btn)
// ⭐ Qidiruv panelli + Telefon/Planshetga moslashuvchan Skeleton Loading
// ⭐ Glassmorphism Toast + Ctrl+1/2/3/4 / Esc + Detail Modal + Modal orqali tahrirlash
// ============================================================

// ═══════════════════════════════════════════════════════════
// GLOBAL O'ZGARUVCHILAR
// ═══════════════════════════════════════════════════════════

let paymentsData = [];
let studentsData = [];
let teachersData = [];
let staffData = [];
let staffPaymentsData = [];
let debtsSummaryMap = {};
let scheduleWatcherInterval = null;
let isScheduleRefreshing = false;

const paymentSectionState = {
    staff: { search: '', pageSize: '10' },
    student: { search: '', pageSize: '10' },
    teacher: { search: '', pageSize: '10' },
    other: { search: '', pageSize: '10' }
};
let lastPaymentSectionSearch = 'staff';
let paymentsLoadError = null;

// To'lov turini har xil maydon nomlaridan aniqlash (paymentType/paymenttype/type),
// bo'lmasa studentId/teacherId dan xulosa chiqarish
function paymentTypeOf(payment) {
    const raw = payment?.paymentType || payment?.paymenttype || payment?.type;
    const t = String(raw || '').trim().toLowerCase();
    if (t === 'teacher_salary' || t === 'student_fee' || t === 'staff_salary' || t === 'other_income') return t;
    if (t.includes('teacher')) return 'teacher_salary';
    if (t.includes('staff')) return 'staff_salary';
    if (t.includes('other')) return 'other_income';
    if (t.includes('student')) return 'student_fee';
    if (payment?.studentId || payment?.studentid) return 'student_fee';
    if (payment?.staffId || payment?.staffid) return 'staff_salary';
    if (payment?.teacherId || payment?.teacherid) return 'teacher_salary';
    return 'student_fee';
}

function isPaidPayment(payment) {
    return String(payment?.status || '').trim().toLowerCase() === 'paid';
}

// ⭐ TO'LOV USULLARI (Click yangi logosi bilan)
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

// ═══════════════════════════════════════════════════════════
// XAVFSIZLIK VA ANIQ PUL HISOB-KITOBI FUNKSIYALARI
// ═══════════════════════════════════════════════════════════

function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function toSafeMoney(value) {
    if (value === null || value === undefined || value === '') return 0;
    const cleaned = typeof value === 'string' ? value.replace(/[\s,]/g, '') : value;
    const num = Number(cleaned);
    if (!Number.isFinite(num) || num < 0) return 0;
    return Math.round(num * 100) / 100;
}

function toTiyin(value) {
    const num = Number(typeof value === 'string' ? value.replace(/[\s,]/g, '') : value);
    if (!Number.isFinite(num)) return 0;
    return Math.round(num * 100);
}

function fromTiyin(tiyin) {
    return Math.round(Number(tiyin) || 0) / 100;
}

function sumMoney(values) {
    const totalTiyin = (values || []).reduce((acc, v) => acc + toTiyin(v), 0);
    return fromTiyin(totalTiyin);
}

function comparePaymentAmounts(actualAmount, expectedAmount) {
    const actualTiyin = toTiyin(actualAmount);
    const expectedTiyin = toTiyin(expectedAmount);

    if (expectedTiyin <= 0) {
        return {
            status: 'unknown',
            expectedAmount: 0,
            actualAmount: fromTiyin(actualTiyin),
            diff: 0,
            absDiff: 0
        };
    }

    const diffTiyin = actualTiyin - expectedTiyin;
    const diff = fromTiyin(diffTiyin);

    if (diffTiyin === 0) {
        return {
            status: 'exact',
            expectedAmount: fromTiyin(expectedTiyin),
            actualAmount: fromTiyin(actualTiyin),
            diff: 0,
            absDiff: 0
        };
    }

    if (diffTiyin < 0) {
        return {
            status: 'underpaid',
            expectedAmount: fromTiyin(expectedTiyin),
            actualAmount: fromTiyin(actualTiyin),
            diff,
            absDiff: Math.abs(diff)
        };
    }

    return {
        status: 'overpaid',
        expectedAmount: fromTiyin(expectedTiyin),
        actualAmount: fromTiyin(actualTiyin),
        diff,
        absDiff: diff
    };
}

function formatMoney(amount) {
    if (amount === null || amount === undefined || amount === '') return "0 so'm";
    const num = Number(amount);
    if (!Number.isFinite(num)) return "0 so'm";
    return Math.round(num).toLocaleString('uz-UZ') + " so'm";
}

function formatScheduleLabel(paymentType, role = 'staff') {
    const type = paymentType || 'monthly_end';
    if (window.Utils && typeof window.Utils.formatPaymentTypeLabel === 'function') {
        return window.Utils.formatPaymentTypeLabel(type, role);
    }
    if (type === 'daily') return 'Kunlik';
    if (type === 'monthly_advance') return 'Oylik (oldindan)';
    return 'Oylik (oy oxirida)';
}

function getEntityDebtSummary(entityType, entityId, cachedEntity = null) {
    if (!entityId) return { unpaidCount: 0, unpaidAmount: 0, debts: [] };
    const key = `${entityType}:${String(entityId)}`;
    const fromMap = debtsSummaryMap && debtsSummaryMap[key];
    if (fromMap) {
        return {
            unpaidCount: Number(fromMap.unpaidCount || 0),
            unpaidAmount: Number(fromMap.unpaidAmount || 0),
            debts: Array.isArray(fromMap.debts) ? fromMap.debts : []
        };
    }
    return {
        unpaidCount: Number(cachedEntity?.unpaidDebtCount || 0),
        unpaidAmount: Number(cachedEntity?.unpaidDebtAmount || 0),
        debts: []
    };
}

function formatDateTimeFull(date) {
    if (!date) return "Noma'lum vaqt";
    try {
        const d = new Date(date);
        if (isNaN(d.getTime())) return "Noma'lum vaqt";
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
    } catch (error) {
        return "Noma'lum vaqt";
    }
}

function toLocalDateTimeString(date) {
    const d = date instanceof Date && !isNaN(date.getTime()) ? date : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function toLocalDateInputValue(date) {
    const d = date instanceof Date && !isNaN(date.getTime()) ? date : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toLocalTimeInputValue(date) {
    const d = date instanceof Date && !isNaN(date.getTime()) ? date : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function getStatusClass(status) {
    const map = { paid: 'paid', pending: 'pending', unpaid: 'unpaid', failed: 'failed', cancelled: 'failed' };
    return map[status] || 'unpaid';
}

function formatStatus(status) {
    const map = {
        paid: "✅ To'langan",
        pending: '⏳ Kutilmoqda',
        unpaid: "❌ To'lanmagan",
        failed: '❌ Bekor qilingan',
        cancelled: '❌ Bekor qilingan'
    };
    return map[status] || escapeHtml(status || '');
}

function renderPaymentMethodDisplay(methodId) {
    // Eski Hisobotlar yozuvlaridagi card/bank qiymatlari ham to'g'ri chiqsin
    const legacy = { card: { name: 'Karta', emoji: '💳', icon: '/Public/other.png' }, bank: { name: "Bank o'tkazmasi", emoji: '🏦', icon: '/Public/other.png' } };
    const method = PAYMENT_METHODS[methodId] || legacy[methodId] || PAYMENT_METHODS.cash;
    const safeName = escapeHtml(method.name);
    const safeIcon = escapeHtml(method.icon);
    const safeEmoji = escapeHtml(method.emoji);
    return `
        <span class="payment-method-display">
            <img src="${safeIcon}" alt="${safeName}"
                 onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='inline-block';">
            <span class="method-emoji" style="display:none;">${safeEmoji}</span>
            <span class="method-name">${safeName}</span>
        </span>
    `;
}

function renderAmountCheckBadge(payment) {
    let check = payment.amountCheck || payment.amountcheck;
    let diff = Number(payment.amountDiff ?? payment.amountdiff ?? 0);
    let expected = Number(payment.expectedAmount ?? payment.expectedamount ?? 0);

    // Agar backenddan kelmagan bo'lsa, keshdagi profil bilan solishtiramiz
    if (!check || check === 'unknown') {
        expected = resolveEntityExpectedFromCache(payment);
        if (expected > 0) {
            const cmp = comparePaymentAmounts(payment.amount, expected);
            check = cmp.status;
            diff = cmp.diff;
        }
    }

    if (!check || check === 'unknown') return '';

    if (check === 'exact') {
        return `<div class="amount-check-badge exact" title="Profil narxiga to'liq mos"><i class="fas fa-check-circle"></i> To'liq</div>`;
    }
    if (check === 'underpaid') {
        return `<div class="amount-check-badge underpaid" title="Profil narxi: ${escapeHtml(formatMoney(expected))}"><i class="fas fa-arrow-down"></i> ${escapeHtml(formatMoney(Math.abs(diff)))} kam</div>`;
    }
    if (check === 'overpaid') {
        return `<div class="amount-check-badge overpaid" title="Profil narxi: ${escapeHtml(formatMoney(expected))}"><i class="fas fa-arrow-up"></i> ${escapeHtml(formatMoney(Math.abs(diff)))} ko'p</div>`;
    }
    return '';
}

function resolveEntityExpectedFromCache(payment) {
    if (!payment) return 0;
    if (payment.staffId || payment.staffid) {
        const sid = String(payment.staffId || payment.staffid);
        const s = staffData.find(x => String(x._id || x.id) === sid);
        return Number(s?.paymentAmount ?? s?.paymentamount ?? s?.salary ?? 0);
    }
    if ((payment.paymentType || payment.paymenttype) === 'teacher_salary' && (payment.teacherId || payment.teacherid)) {
        const tid = String(payment.teacherId || payment.teacherid);
        const t = teachersData.find(x => String(x._id || x.id) === tid);
        return Number(t?.paymentAmount ?? t?.paymentamount ?? t?.salary ?? 0);
    }
    if (payment.studentId || payment.studentid) {
        const stId = String(payment.studentId || payment.studentid);
        const st = studentsData.find(x => String(x._id || x.id) === stId);
        return Number(st?.paymentAmount ?? st?.paymentamount ?? st?.monthlyPayment ?? st?.monthlypayment ?? 0);
    }
    return 0;
}

function renderScheduleSubInfo(payment) {
    const scheduledAt = payment.scheduledAt || payment.scheduledat;
    const executedAt = payment.executedAt || payment.executedat;

    if (payment.status === 'pending' && scheduledAt) {
        return `<div class="scheduled-sub-info pending"><i class="fas fa-clock"></i> Reja: ${escapeHtml(formatDateTimeFull(scheduledAt))}</div>`;
    }
    if (payment.status === 'paid' && executedAt) {
        return `<div class="scheduled-sub-info executed"><i class="fas fa-bolt"></i> Ijro: ${escapeHtml(formatDateTimeFull(executedAt))}</div>`;
    }
    return '';
}

// ═══════════════════════════════════════════════════════════
// TOAST XABARLARI
// ═══════════════════════════════════════════════════════════

function showToast(msg, type) {
    document.querySelectorAll('.custom-toast').forEach(t => t.remove());
    const isMobile = window.innerWidth <= 480;
    const colors = {
        error: { bg: '#fef2f2', border: '#fecaca', color: '#dc2626', icon: 'fa-exclamation-circle' },
        success: { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46', icon: 'fa-check-circle' },
        warning: { bg: '#fffbeb', border: '#fde68a', color: '#92400e', icon: 'fa-exclamation-triangle' }
    };
    const c = colors[type] || colors.error;

    const div = document.createElement('div');
    div.className = 'custom-toast';
    div.style.cssText = `
        position: fixed;
        top: ${isMobile ? '70px' : '20px'};
        right: ${isMobile ? '12px' : '20px'};
        left: ${isMobile ? '12px' : 'auto'};
        z-index: 100001;
        padding: 14px 18px;
        background: ${c.bg};
        border: 1px solid ${c.border};
        border-radius: 10px;
        color: ${c.color};
        max-width: ${isMobile ? 'none' : '420px'};
        box-shadow: 0 10px 40px rgba(0,0,0,0.14);
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 0.85rem;
        font-family: 'Inter', sans-serif;
        animation: toastSlideIn 0.3s ease;
    `;
    div.innerHTML = `
        <i class="fas ${c.icon}"></i>
        <span style="flex:1;word-break:break-word;">${escapeHtml(msg)}</span>
        <button type="button" onclick="this.parentElement.remove()" style="background: none; border: none; color: ${c.color}; cursor: pointer; font-size: 1.1rem; padding: 0 4px;">×</button>
    `;
    document.body.appendChild(div);

    setTimeout(() => {
        if (div.parentElement) {
            div.style.opacity = '0';
            div.style.transition = 'opacity 0.3s ease';
            setTimeout(() => div.remove(), 300);
        }
    }, type === 'success' ? 3600 : 5000);
}

function showError(msg) { showToast(msg, 'error'); }
function showSuccess(msg) { showToast(msg, 'success'); }
function showWarning(msg) { showToast(msg, 'warning'); }

if (!document.getElementById('toastAnimationStyle')) {
    const style = document.createElement('style');
    style.id = 'toastAnimationStyle';
    style.textContent = `
        @keyframes toastSlideIn {
            from { opacity: 0; transform: translateY(-20px); }
            to { opacity: 1; transform: translateY(0); }
        }
    `;
    document.head.appendChild(style);
}

// ═══════════════════════════════════════════════════════════
// ⭐ SKELETON LOADING (Qidiruv paneli + Desktop/Tablet/Telefon moslashuvchan)
// ═══════════════════════════════════════════════════════════
function injectPaymentsSkeletonStyles() {
    if (document.getElementById('paymentsSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'paymentsSkeletonStyles';
    style.textContent = `
        /* Real oraliqlar: toolbar margin:20 32 0, stats padding:20 32 0,
           total padding:14 32 0, bo'limlar padding:20 32 (max-width:1150).
           skeleton.css mobil !important paddingi shu sahifaga mos emas. */
        #paymentsSkeleton.skeleton-payments-wrap {
            width: 100%;
            box-sizing: border-box;
            padding: 20px 32px 0 !important;
            animation: fadeInPaymentsSkeleton 0.25s ease;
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
            animation: shimmerPayments 1.4s infinite;
        }
        [data-theme="light"] .skeleton-box::after {
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.65), transparent);
        }
        @keyframes shimmerPayments {
            100% { transform: translateX(100%); }
        }
        @keyframes fadeInPaymentsSkeleton {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        .skeleton-line {
            height: 12px;
            border-radius: 6px;
        }

        /* 1. Qidiruv va filter paneli skeleton */
        .skeleton-toolbar {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px;
            margin-bottom: 20px;
            border-radius: 12px;
            border: 1px solid var(--surface-border, var(--border-color));
            background: var(--surface-grad, var(--bg-card));
            box-shadow: var(--hl), var(--shadow-sm);
            flex-wrap: wrap;
            box-sizing: border-box;
        }
        .skeleton-toolbar-summary {
            width: 250px; height: 48px; border-radius: 9px; flex: 0 1 250px;
        }
        .skeleton-toolbar-filters {
            display: flex;
            gap: 8px;
            flex-wrap: wrap;
        }
        .skeleton-toolbar-select {
            width: 150px;
            height: 39px;
            border-radius: 8px;
        }
        .skeleton-toolbar-btn {
            width: 162px;
            height: 39px;
            border-radius: 8px;
            flex-shrink: 0;
        }

        /* 2. Statistika kartalari skeleton */
        .skeleton-stats-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 14px;
            margin-bottom: 14px;
        }
        .skeleton-stat-card {
            min-height: 82px;
            border-radius: 12px;
            display: flex;
            padding: 18px 22px;
            align-items: center;
            gap: 14px;
            border: 1px solid var(--surface-border, var(--border-color));
            background: var(--surface-grad, var(--bg-card));
            box-sizing: border-box;
        }

        /* 3. Jami xarajatlar kartasi skeleton */
        .skeleton-total-card {
            border-radius: 14px;
            padding: 22px 28px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
            border: 1px solid var(--surface-border, var(--border-color));
            background: var(--surface-grad, var(--bg-card));
            min-height: 100px;
            margin-bottom: 20px;
            box-sizing: border-box;
        }
        .skeleton-total-left {
            display: flex;
            align-items: center;
            gap: 16px;
            flex: 1;
            min-width: 0;
        }
        .skeleton-total-icon {
            width: 56px;
            height: 56px;
            border-radius: 12px;
            flex-shrink: 0;
        }
        .skeleton-total-right {
            display: flex;
            align-items: center;
            gap: 16px;
            flex-shrink: 0;
        }
        .skeleton-total-amount {
            width: 170px;
            height: 28px;
            border-radius: 8px;
        }
        .skeleton-total-arrow {
            width: 40px;
            height: 40px;
            border-radius: 8px;
            flex-shrink: 0;
        }

        /* 4. Jadval bo'limlari skeleton */
        #paymentsSkeleton .skeleton-section {
            /* Real bo'lim wrap ichidagi 32px dan tashqarida: max-width:1150,
               padding:20 32. Shu kenglik/qo'shimcha bilan jadval chetlari mos. */
            width: calc(100% + 64px);
            max-width: 1150px;
            margin-left: 50%;
            transform: translateX(-50%);
            padding: 0 32px;
            box-sizing: border-box;
            margin-bottom: 40px;
        }
        #paymentsSkeleton .skeleton-section:last-child {
            margin-bottom: 20px;
        }
        .skeleton-section-controls {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 12px;
            flex-wrap: wrap;
        }
        .skeleton-section-head {
            display: flex;
            align-items: center;
            gap: 10px;
            margin-bottom: 12px;
            padding-bottom: 10px;
            border-bottom: 1px solid var(--surface-border, var(--border-color));
        }
        .skeleton-table-wrap {
            border: 1px solid var(--surface-border, var(--border-color));
            border-radius: 12px;
            /* Real jadval min-width:1200 va gorizontal scroll qiladi */
            overflow-x: auto;
            overflow-y: hidden;
            background: var(--surface-grad, var(--bg-card));
        }
        .skeleton-table-head,
        .skeleton-table-row {
            display: grid;
            grid-template-columns: 1.4fr 1fr 0.8fr 0.9fr 1.1fr 1.1fr 70px;
            min-width: 1200px;
            gap: 14px;
            align-items: center;
            padding: 14px 18px !important;
            border-bottom: 1px solid var(--surface-edge, var(--border-color));
            box-sizing: border-box;
        }
        .skeleton-table-head {
            background: rgba(128, 128, 128, 0.06);
        }
        .skeleton-table-row:last-child {
            border-bottom: none;
        }
        /* O'quvchi bo'limida 8 ustun (o'qituvchi ustuni qo'shimcha) */
        #paymentsSkeleton .skeleton-table-8 .skeleton-table-head,
        #paymentsSkeleton .skeleton-table-8 .skeleton-table-row {
            grid-template-columns: 1.3fr 1.1fr 1fr 0.7fr 0.9fr 1fr 1.1fr 70px;
        }

        @media (max-width: 1024px) {
            .skeleton-stats-grid {
                grid-template-columns: repeat(2, 1fr);
            }
        }

        @media (max-width: 768px) {
            #paymentsSkeleton.skeleton-payments-wrap {
                padding: 12px 16px 0 !important;
            }
            .skeleton-toolbar {
                flex-direction: column;
                align-items: stretch;
                padding: 10px;
                gap: 12px;
                margin-bottom: 16px;
            }
.skeleton-toolbar-summary {
                width: 100%; flex: 1 1 auto;
            }
            .skeleton-toolbar-filters {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 8px;
                width: 100%;
            }
            .skeleton-toolbar-select {
                width: 100%;
            }
            .skeleton-toolbar-btn {
                width: 100%;
            }
            #paymentsSkeleton .skeleton-stats-grid {
                grid-template-columns: minmax(0, 1fr) !important;
                gap: 10px !important;
                margin-bottom: 12px;
            }
            /* Real stat karta mobilda ham padding:18 22, balandlik 82 */
            #paymentsSkeleton .skeleton-stat-card {
                padding: 18px 22px !important;
                min-height: 82px;
            }
            .skeleton-total-card {
                flex-direction: column;
                align-items: flex-start;
                gap: 16px;
                padding: 20px !important;
                min-height: 0;
                border-radius: 12px;
                margin-bottom: 16px;
            }
            .skeleton-total-left {
                width: 100%;
                gap: 12px;
            }
            .skeleton-total-icon {
                width: 46px;
                height: 46px;
                border-radius: 10px;
            }
            .skeleton-total-sub-line {
                display: none;
            }
            .skeleton-total-right {
                width: 100%;
                justify-content: space-between;
                margin-top: 8px;
            }
            #paymentsSkeleton .skeleton-section {
                width: calc(100% + 32px);
                padding: 0 16px !important;
                margin-bottom: 32px;
            }
            #paymentsSkeleton .skeleton-section:last-child {
                margin-bottom: 16px;
            }
            .skeleton-section-search {
                flex-basis: 100% !important;
            }
            .skeleton-total-amount {
                width: 140px;
                height: 22px;
            }
            .skeleton-total-arrow {
                width: 34px;
                height: 34px;
            }
        }

        @media (max-width: 480px) {
            .skeleton-total-card {
                padding: 16px;
                gap: 12px;
            }
            .skeleton-total-icon {
                width: 42px;
                height: 42px;
            }
            .skeleton-total-amount {
                width: 120px;
                height: 20px;
            }
            .skeleton-total-arrow {
                width: 30px;
                height: 30px;
            }
            .skeleton-section-controls-label {
                flex-basis: 100%;
            }
        }

        @media (max-width: 360px) {
            .skeleton-toolbar-filters {
                grid-template-columns: 1fr;
            }
        }
    `;
    document.head.appendChild(style);
}

function showPaymentsSkeleton() {
    injectPaymentsSkeletonStyles();

    const toolbar = document.querySelector('.payments-toolbar');
    const statsGrid = document.querySelector('.payments-stats-grid');
    const totalWrapper = document.querySelector('.payments-total-wrapper');
    const sections = document.querySelectorAll('.payments-section');

    if (toolbar) toolbar.style.display = 'none';
    if (statsGrid) statsGrid.style.display = 'none';
    if (totalWrapper) totalWrapper.style.display = 'none';
    sections.forEach(s => { s.style.display = 'none'; });

    if (document.getElementById('paymentsSkeleton')) return;

    const mainContent = document.querySelector('.main-content');
    if (!mainContent) return;

    const skeleton = document.createElement('div');
    skeleton.id = 'paymentsSkeleton';
    skeleton.className = 'skeleton-payments-wrap';

    const toolbarHtml = `
        <div class="skeleton-toolbar">
            <div class="skeleton-box skeleton-toolbar-summary"></div>
            <div class="skeleton-toolbar-filters">
                <div class="skeleton-box skeleton-toolbar-select"></div>
                <div class="skeleton-box skeleton-toolbar-select"></div>
            </div>
            <div class="skeleton-box skeleton-toolbar-btn"></div>
        </div>
    `;

    let statsHtml = '<div class="skeleton-stats-grid">';
    for (let i = 0; i < 4; i++) {
        statsHtml += `
            <div class="skeleton-stat-card">
                <div class="skeleton-box" style="width: 44px; height: 44px; border-radius: 10px; flex-shrink: 0;"></div>
                <div style="flex: 1; min-width: 0;">
                    <div class="skeleton-box skeleton-line" style="width: 55%; margin-bottom: 8px;"></div>
                    <div class="skeleton-box skeleton-line" style="width: 72%; height: 18px;"></div>
                </div>
            </div>
        `;
    }
    statsHtml += '</div>';

    const totalHtml = `
        <div class="skeleton-total-card">
            <div class="skeleton-total-left">
                <div class="skeleton-box skeleton-total-icon"></div>
                <div style="flex: 1; min-width: 0;">
                    <div class="skeleton-box skeleton-line" style="width: 170px; max-width: 75%; height: 15px; margin-bottom: 8px;"></div>
                    <div class="skeleton-box skeleton-line skeleton-total-sub-line" style="width: 240px; max-width: 90%;"></div>
                </div>
            </div>
            <div class="skeleton-total-right">
                <div class="skeleton-box skeleton-total-amount"></div>
                <div class="skeleton-box skeleton-total-arrow"></div>
            </div>
        </div>
    `;

    let sectionsHtml = '';
    for (let s = 0; s < 3; s++) {
        const isStudent = s === 2;
        const cols = isStudent ? 8 : 7;
        let tableRows = '';
        for (let i = 0; i < 4; i++) {
            let cells = '';
            for (let c = 0; c < cols - 1; c++) {
                cells += `<div class="skeleton-box skeleton-line" style="width: ${78 + (c % 3) * 5}%;"></div>`;
            }
            tableRows += `
                <div class="skeleton-table-row">
                    ${cells}
                    <div style="display:flex; gap:6px;">
                        <div class="skeleton-box" style="width:32px; height:32px; border-radius:8px;"></div>
                        <div class="skeleton-box" style="width:32px; height:32px; border-radius:8px;"></div>
                    </div>
                </div>
            `;
        }
        let headCells = '';
        for (let c = 0; c < cols; c++) {
            headCells += `<div class="skeleton-box skeleton-line" style="width: ${c === cols - 1 ? 100 : 62}%; height: 13px;"></div>`;
        }

        sectionsHtml += `
            <div class="skeleton-section">
                <div class="skeleton-section-head">
                    <div class="skeleton-box skeleton-line" style="width: 185px; max-width: 60%; height: 18px;"></div>
                    <div class="skeleton-box skeleton-line" style="width: 56px; height: 20px; border-radius: 8px; margin-left: auto;"></div>
                </div>
                <div class="skeleton-section-controls">
                    <div class="skeleton-box skeleton-line skeleton-section-controls-label" style="width: 118px; height: 12px;"></div>
                    <div class="skeleton-box" style="width: 92px; height: 36px; border-radius: 8px; flex-shrink: 0;"></div>
                    <div class="skeleton-box skeleton-section-search" style="flex: 1 1 230px; min-width: 180px; height: 36px; border-radius: 8px;"></div>
                </div>
                <div class="skeleton-table-wrap${isStudent ? ' skeleton-table-8' : ''}">
                    <div class="skeleton-table-head">
                        ${headCells}
                    </div>
                    <div>${tableRows}</div>
                </div>
            </div>
        `;
    }

    skeleton.innerHTML = toolbarHtml + statsHtml + totalHtml + sectionsHtml;

    if (toolbar && toolbar.parentNode) {
        toolbar.parentNode.insertBefore(skeleton, toolbar);
    } else {
        mainContent.appendChild(skeleton);
    }
}

function hidePaymentsSkeleton() {
    const skeleton = document.getElementById('paymentsSkeleton');
    if (skeleton) skeleton.remove();

    const toolbar = document.querySelector('.payments-toolbar');
    const statsGrid = document.querySelector('.payments-stats-grid');
    const totalWrapper = document.querySelector('.payments-total-wrapper');
    const sections = document.querySelectorAll('.payments-section');

    if (toolbar) toolbar.style.display = '';
    if (statsGrid) statsGrid.style.display = '';
    if (totalWrapper) totalWrapper.style.display = '';
    sections.forEach(s => { s.style.display = ''; });
}

// ═══════════════════════════════════════════════════════════
// ⭐ ENHANCEMENT STILLARI VA FALLBACK UI ("To'liq" + Reja + Qarz + Badge)
// ═══════════════════════════════════════════════════════════
function injectPaymentEnhancementStyles() {
    if (document.getElementById('paymentEnhancementStyles')) return;
    const style = document.createElement('style');
    style.id = 'paymentEnhancementStyles';
    style.textContent = `
        .amount-input-row {
            display: flex;
            align-items: stretch;
            gap: 8px;
        }
        .amount-input-row input {
            flex: 1;
            min-width: 0;
        }
        .btn-fill-full {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            padding: 0 14px;
            border-radius: 8px;
            font-size: 0.8rem;
            font-weight: 600;
            white-space: nowrap;
            cursor: pointer;
            font-family: inherit;
            background: var(--btn-secondary-bg);
            color: var(--btn-secondary-color);
            border: 1px solid var(--btn-secondary-border);
            box-shadow: var(--btn-secondary-hl), var(--btn-secondary-shadow);
            transition: background 0.15s ease, border-color 0.15s ease;
        }
        .btn-fill-full:hover:not(:disabled) {
            background: var(--btn-secondary-bg-hover);
            border-color: var(--btn-secondary-border-hover);
        }
        .btn-fill-full:disabled {
            opacity: 0.6;
            cursor: wait;
        }
        .amount-profile-info {
            margin-top: 8px;
            padding: 10px 12px;
            border-radius: 8px;
            font-size: 0.78rem;
            line-height: 1.45;
            border: 1px solid var(--surface-border, var(--border-color));
            background: rgba(128, 128, 128, 0.06);
            color: var(--text-secondary);
            display: none;
        }
        .amount-profile-info.visible { display: block; }
        .amount-profile-info.exact {
            border-color: rgba(34, 197, 94, 0.35);
            background: rgba(34, 197, 94, 0.08);
            color: #16a34a;
        }
        [data-theme="dark"] .amount-profile-info.exact { color: #4ade80; }
        .amount-profile-info.underpaid {
            border-color: rgba(245, 158, 11, 0.4);
            background: rgba(245, 158, 11, 0.09);
            color: #b45309;
        }
        [data-theme="dark"] .amount-profile-info.underpaid { color: #fbbf24; }
        .amount-profile-info.overpaid {
            border-color: rgba(59, 130, 246, 0.4);
            background: rgba(59, 130, 246, 0.09);
            color: #1d4ed8;
        }
        [data-theme="dark"] .amount-profile-info.overpaid { color: #60a5fa; }
        .amount-profile-info .info-sub {
            margin-top: 6px;
            font-size: 0.74rem;
            color: var(--text-muted);
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px;
        }
        .amount-debt-alert {
            margin-top: 8px;
            padding: 8px 10px;
            border-radius: 7px;
            border: 1px solid rgba(239, 68, 68, 0.35);
            background: rgba(239, 68, 68, 0.09);
            color: #dc2626;
            font-size: 0.75rem;
            line-height: 1.45;
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        [data-theme="dark"] .amount-debt-alert {
            color: #f87171;
            background: rgba(239, 68, 68, 0.14);
        }
        .amount-debt-alert-row {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }
        .amount-debt-note {
            font-size: 0.7rem;
            opacity: 0.9;
        }
        .btn-apply-remaining,
        .btn-apply-debt {
            padding: 3px 9px;
            border-radius: 6px;
            font-size: 0.72rem;
            font-weight: 600;
            cursor: pointer;
            border: 1px solid var(--btn-secondary-border);
            background: var(--btn-secondary-bg);
            color: var(--btn-secondary-color);
            font-family: inherit;
        }
        .btn-apply-debt {
            border-color: rgba(239, 68, 68, 0.45);
            background: rgba(239, 68, 68, 0.15);
            color: #dc2626;
        }
        [data-theme="dark"] .btn-apply-debt {
            color: #fca5a5;
        }
        .btn-apply-debt:hover {
            background: rgba(239, 68, 68, 0.25);
        }
        .schedule-type-tag {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 2px 7px;
            border-radius: 5px;
            font-size: 0.69rem;
            font-weight: 600;
            background: rgba(128, 128, 128, 0.14);
            color: var(--text-primary);
            margin-left: 6px;
        }

        .scheduled-payment-box {
            margin-top: 12px;
            padding: 14px;
            border-radius: 10px;
            border: 1px solid var(--surface-border, var(--border-color));
            background: rgba(128, 128, 128, 0.05);
        }
        .scheduled-payment-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
            margin-top: 8px;
        }
        @media (max-width: 480px) {
            .scheduled-payment-grid { grid-template-columns: 1fr; }
        }
        .scheduled-presets {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            margin-top: 10px;
        }
        .scheduled-preset-btn {
            padding: 5px 10px;
            border-radius: 6px;
            font-size: 0.72rem;
            font-weight: 600;
            cursor: pointer;
            font-family: inherit;
            border: 1px solid var(--btn-secondary-border);
            background: var(--btn-secondary-bg);
            color: var(--btn-secondary-color);
        }
        .scheduled-preset-btn:hover {
            background: var(--btn-secondary-bg-hover);
        }
        .scheduled-preview {
            margin-top: 8px;
            font-size: 0.76rem;
            color: var(--text-muted);
        }

        .amount-check-badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            margin-top: 4px;
            padding: 2px 8px;
            border-radius: 6px;
            font-size: 0.68rem;
            font-weight: 600;
        }
        .amount-check-badge.exact {
            background: rgba(34, 197, 94, 0.12);
            color: #16a34a;
        }
        [data-theme="dark"] .amount-check-badge.exact { color: #4ade80; }
        .amount-check-badge.underpaid {
            background: rgba(245, 158, 11, 0.14);
            color: #b45309;
        }
        [data-theme="dark"] .amount-check-badge.underpaid { color: #fbbf24; }
        .amount-check-badge.overpaid {
            background: rgba(59, 130, 246, 0.14);
            color: #1d4ed8;
        }
        [data-theme="dark"] .amount-check-badge.overpaid { color: #60a5fa; }

        .scheduled-sub-info {
            margin-top: 4px;
            font-size: 0.68rem;
            color: var(--text-muted);
            display: flex;
            align-items: center;
            gap: 4px;
        }
        .scheduled-sub-info.executed { color: #16a34a; }
        [data-theme="dark"] .scheduled-sub-info.executed { color: #4ade80; }
    `;
    document.head.appendChild(style);
}

// Agar payments.html ning eski versiyasi ishlatilayotgan bo'lsa, kerakli tugma va maydonlarni avtomatik qo'shadi
function ensurePaymentEnhancementUI() {
    injectPaymentEnhancementStyles();

    const typeFilter = document.getElementById('paymentTypeFilter');
    if (typeFilter && !typeFilter.querySelector('option[value="staff_salary"]')) {
        const opt = document.createElement('option');
        opt.value = 'staff_salary';
        opt.textContent = 'Xodim maoshi';
        typeFilter.appendChild(opt);
    }

    const amountInput = document.getElementById('paymentAmount');
    if (amountInput && !document.getElementById('fillFullAmountBtn')) {
        const amountGroup = amountInput.closest('.form-group');
        if (amountGroup) {
            const row = document.createElement('div');
            row.className = 'amount-input-row';
            amountInput.parentNode.insertBefore(row, amountInput);
            row.appendChild(amountInput);

            const fullBtn = document.createElement('button');
            fullBtn.type = 'button';
            fullBtn.id = 'fillFullAmountBtn';
            fullBtn.className = 'btn-fill-full';
            fullBtn.title = "Profildagi to'liq summani olish";
            fullBtn.innerHTML = '<i class="fas fa-magic"></i> To\'liq';
            row.appendChild(fullBtn);

            if (!document.getElementById('amountProfileInfo')) {
                const infoDiv = document.createElement('div');
                infoDiv.id = 'amountProfileInfo';
                infoDiv.className = 'amount-profile-info';
                infoDiv.style.display = 'none';
                amountGroup.appendChild(infoDiv);
            }
        }
    }

    const statusSelect = document.getElementById('paymentStatus');
    if (statusSelect && !document.getElementById('scheduledPaymentGroup')) {
        const statusGroup = statusSelect.closest('.form-group');
        if (statusGroup) {
            const schedGroup = document.createElement('div');
            schedGroup.id = 'scheduledPaymentGroup';
            schedGroup.className = 'form-group scheduled-payment-box';
            schedGroup.style.display = 'none';
            schedGroup.innerHTML = `
                <label><i class="fas fa-clock"></i> Qachon to'lov qilinsin? (Sana, Oy, Yil va Vaqt) <span class="required">*</span></label>
                <div class="scheduled-payment-grid">
                    <div>
                        <input type="date" id="paymentScheduledDate" />
                    </div>
                    <div>
                        <input type="time" id="paymentScheduledTime" step="1" />
                    </div>
                </div>
                <div class="scheduled-presets">
                    <button type="button" class="scheduled-quick-btn" data-preset="10m">+10 daqiqa</button>
                    <button type="button" class="scheduled-quick-btn" data-preset="1h">+1 soat</button>
                    <button type="button" class="scheduled-quick-btn" data-preset="tomorrow9">Ertaga 09:00</button>
                    <button type="button" class="scheduled-quick-btn" data-preset="nextMonth1">Keyingi oy 1-kuni</button>
                </div>
                <div class="scheduled-preview" id="scheduledPreview"></div>
            `;
            statusGroup.parentNode.insertBefore(schedGroup, statusGroup.nextSibling);
        }
    }
}

// ═══════════════════════════════════════════════════════════
// ⭐ GLASSMORPHISM TOAST
// ═══════════════════════════════════════════════════════════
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
        background: ${isDark ? 'rgba(30, 30, 35, 0.72)' : 'rgba(255, 255, 255, 0.78)'};
        backdrop-filter: blur(16px) saturate(180%);
        -webkit-backdrop-filter: blur(16px) saturate(180%);
        border: 1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)'};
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

// ═══════════════════════════════════════════════════════════
// DOMContentLoaded
// ═══════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    if (!token) { window.location.href = 'index.html'; return; }

    const user = Auth.getUser();
    if (user) {
        const userNameEl = document.getElementById('userName');
        const userInitialEl = document.getElementById('userInitial');
        if (userNameEl) userNameEl.textContent = user.fullName || 'Admin';
        if (userInitialEl) userInitialEl.textContent = Auth.getUserInitial();
    }

    const savedTheme = localStorage.getItem('theme') || 'dark';
    const validTheme = (savedTheme === 'light' || savedTheme === 'dark') ? savedTheme : 'dark';
    if (window.Theme && typeof window.Theme.applyTheme === 'function') {
        window.Theme.applyTheme(validTheme);
    } else {
        document.documentElement.setAttribute('data-theme', validTheme);
    }

    ensurePaymentEnhancementUI();
    showPaymentsSkeleton();

    await loadData();

    hidePaymentsSkeleton();
    showGlassToast("To'lovlar yuklandi");

    setupListeners();
    setupKeyboardShortcuts();
    setupStatDetails();
    startScheduleWatcher();
});

// ═══════════════════════════════════════════════════════════
// ⭐ MODAL ESC boshqaruvi
// ═══════════════════════════════════════════════════════════

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            const paymentModal = document.getElementById('paymentModal');
            const detailModal = document.getElementById('detailModal');
            if (paymentModal && paymentModal.classList.contains('active')) {
                e.preventDefault();
                closeModal();
                return;
            }
            if (detailModal && detailModal.classList.contains('active')) {
                e.preventDefault();
                detailModal.classList.remove('active');
                return;
            }
        }
    });
}

// ═══════════════════════════════════════════════════════════
// ⭐ STATS + TOTAL CARD CLICK — DETAIL MODAL
// ═══════════════════════════════════════════════════════════

function setupStatDetails() {
    const detailModal = document.getElementById('detailModal');
    const detailIcon = document.getElementById('detailIcon');
    const detailIconFa = document.getElementById('detailIconFa');
    const detailLabel = document.getElementById('detailLabel');
    const detailValue = document.getElementById('detailValue');
    const detailSub = document.getElementById('detailSub');

    if (!detailModal) return;

    function openDetail(opts) {
        const { color, iconFa, label, value, sub } = opts;
        if (detailIcon) detailIcon.className = 'detail-modal-icon ' + (color || 'purple');
        if (detailIconFa) detailIconFa.className = 'fas ' + (iconFa || 'fa-wallet');
        if (detailLabel) detailLabel.textContent = label || 'Jami';
        if (detailValue) detailValue.textContent = value || '0';
        if (detailSub) detailSub.textContent = sub || '';
        detailModal.classList.add('active');
    }

    document.querySelectorAll('.payment-stat-card').forEach(card => {
        card.addEventListener('click', function() {
            const stat = card.dataset.stat;
            const cardValueEl = card.querySelector('.stat-value');
            const cardLabelEl = card.querySelector('.stat-label');
            const cardValue = cardValueEl ? cardValueEl.textContent : '0';
            const cardLabel = cardLabelEl ? cardLabelEl.textContent : 'Jami';

            let color = 'purple';
            let iconFa = 'fa-wallet';
            let sub = '';

            if (stat === 'total') {
                color = 'blue';
                iconFa = 'fa-wallet';
                sub = "Barcha to'lovlar soni";
            } else if (stat === 'paid') {
                color = 'green';
                iconFa = 'fa-check-circle';
                sub = "To'langan barcha to'lovlar summasi";
            } else if (stat === 'pending') {
                color = 'orange';
                iconFa = 'fa-clock';
                sub = "Kutilayotgan to'lovlar summasi";
            } else if (stat === 'student') {
                color = 'purple';
                iconFa = 'fa-user-graduate';
                sub = "O'quvchilardan tushgan to'lovlar";
            }

            openDetail({ color, iconFa, label: cardLabel, value: cardValue, sub });
        });
    });

    const totalExpenseCard = document.getElementById('totalExpenseCard');
    if (totalExpenseCard) {
        totalExpenseCard.addEventListener('click', function() {
            const valueEl = document.getElementById('totalExpenseAmount');
            const value = valueEl ? valueEl.textContent : "0 so'm";
            openDetail({
                color: 'purple',
                iconFa: 'fa-money-bill-trend-up',
                label: 'Jami xarajatlar',
                value,
                sub: "To'langan o'qituvchi va xodim maoshlari"
            });
        });
    }

    const detailClose = document.getElementById('detailClose');
    if (detailClose) {
        detailClose.addEventListener('click', function() {
            detailModal.classList.remove('active');
        });
    }

    detailModal.addEventListener('click', function(e) {
        if (e.target === detailModal) detailModal.classList.remove('active');
    });
}

// ═══════════════════════════════════════════════════════════
// MA'LUMOTLARNI YUKLASH
// ═══════════════════════════════════════════════════════════

// Yuklashlar ketma-ket bajariladi: yuklash ketayotgan paytda kelgan
// yangi so'rov (masalan, to'lov qo'shgandan keyingi yangilash) tashlab
// yuborilmaydi, navbatga qo'yilib joriy yuklashdan keyin qayta bajariladi.
// Ilgari generation guard post-add yangilashning renderini bekor qilib,
// ro'yxat/sanoqlar sahifa yangilanmaguncha eski qolardi; ustiga eski
// yuklash yangi ma'lumot ustiga yozib, render qilmasdan ketardi.
let loadDataInFlight = null;
let loadDataQueued = false;
let loadDataQueuedSilent = true;
async function loadData(silent = false) {
    if (loadDataInFlight) {
        loadDataQueued = true;
        loadDataQueuedSilent = loadDataQueuedSilent && silent;
        return loadDataInFlight;
    }
    loadDataInFlight = (async () => {
        let nextSilent = silent;
        do {
            loadDataQueued = false;
            loadDataQueuedSilent = true;
            await loadDataOnce(nextSilent);
            nextSilent = loadDataQueuedSilent;
        } while (loadDataQueued);
    })();
    try {
        await loadDataInFlight;
    } finally {
        loadDataInFlight = null;
    }
}

async function loadDataOnce(silent = false) {
    try {
        if (!silent) console.log("📡 Ma'lumotlar yuklanmoqda...");

        const debtsPromise = (window.API && typeof API.getDebtsSummary === 'function')
            ? API.getDebtsSummary().catch(() => null)
            : Promise.resolve(null);

        const [teachersRes, studentsRes, staffRes, paymentsRes, staffPaymentsRes, debtsRes] = await Promise.all([
            API.getTeachers(),
            API.getStudents(),
            API.getStaff(),
            API.getPayments(),
            API.getAllStaffPayments(),
            debtsPromise
        ]);

        if (teachersRes?.success) teachersData = teachersRes.data || [];
        if (studentsRes?.success) studentsData = studentsRes.data || [];
        if (staffRes?.success) staffData = staffRes.data || [];
        let finalPaymentsRes = paymentsRes;
        if (!finalPaymentsRes?.success) {
            // Bir marta qayta urinish (server/LB vaqtinchalik xatosi bo'lishi mumkin)
            await new Promise(r => setTimeout(r, 800));
            finalPaymentsRes = await API.getPayments().catch(() => finalPaymentsRes);
        }
        if (finalPaymentsRes?.success) {
            paymentsData = finalPaymentsRes.data || [];
            paymentsLoadError = null;
        } else {
            paymentsLoadError = finalPaymentsRes?.message || "To'lovlarni yuklab bo'lmadi";
            if (!silent) showError(paymentsLoadError);
        }
        if (staffPaymentsRes?.success) staffPaymentsData = staffPaymentsRes.data || [];
        if (debtsRes?.success) {
            debtsSummaryMap = debtsRes.data?.byEntity || debtsRes.byEntity || {};
        }

        renderStats();
        filterPayments();
        populateSelects();
        updateAmountCheckUI();
    } catch (error) {
        console.error("❌ Ma'lumotlarni yuklash xatosi:", error);
        if (!silent) showError('Tarmoq xatosi!');
    }
}

// Har 15 soniyada muddati kelgan "Kutilmoqda" to'lovlarni kuzatadi va yangilaydi
function startScheduleWatcher() {
    if (scheduleWatcherInterval) clearInterval(scheduleWatcherInterval);
    scheduleWatcherInterval = setInterval(async () => {
        if (isScheduleRefreshing) return;
        const nowMs = Date.now();
        const hasDue = [...paymentsData, ...staffPaymentsData].some(p => {
            if (p.status !== 'pending') return false;
            const sched = p.scheduledAt || p.scheduledat;
            if (!sched) return false;
            const t = new Date(sched).getTime();
            return !isNaN(t) && t <= nowMs;
        });

        if (hasDue) {
            isScheduleRefreshing = true;
            try {
                await loadData(true);
            } finally {
                isScheduleRefreshing = false;
            }
        }
    }, 15000);
}

// ═══════════════════════════════════════════════════════════
// ⭐ SELECT'LARNI TO'LDIRISH
// ═══════════════════════════════════════════════════════════

function populateSelects() {
    const studentSelect = document.getElementById('paymentStudent');
    if (studentSelect) {
        const prevVal = studentSelect.value;
        studentSelect.innerHTML = `<option value="">O'quvchi tanlang...</option>` +
            studentsData.map(s => {
                const sid = String(s._id || s.id || '');
                const tid = String(s.teacherId || s.teacherid || '');
                const amount = Number(s.paymentAmount ?? s.paymentamount ?? s.monthlyPayment ?? s.monthlypayment ?? 0);
                const pType = s.paymentType || s.paymenttype || 'monthly_end';
                const debtInfo = getEntityDebtSummary('student', sid, s);
                const debtText = debtInfo.unpaidCount > 0
                    ? ` — 🔴 ${debtInfo.unpaidCount} ta qarz (${formatMoney(debtInfo.unpaidAmount)})`
                    : '';
                return `<option value="${escapeHtml(sid)}" data-teacher="${escapeHtml(tid)}" data-monthly="${amount}" data-amount="${amount}" data-payment-type="${escapeHtml(pType)}">${escapeHtml(s.fullName || s.fullname || '')}${escapeHtml(debtText)}</option>`;
            }).join('');
        if (prevVal) studentSelect.value = prevVal;
    }

    const teacherSelect = document.getElementById('paymentTeacher');
    if (teacherSelect) {
        const prevVal = teacherSelect.value;
        teacherSelect.innerHTML = `<option value="">O'qituvchi tanlang...</option>` +
            teachersData.map(t => {
                const tid = String(t._id || t.id || '');
                const amount = Number(t.paymentAmount ?? t.paymentamount ?? t.salary ?? 0);
                const pType = t.paymentType || t.paymenttype || 'monthly_end';
                const debtInfo = getEntityDebtSummary('teacher', tid, t);
                const debtText = debtInfo.unpaidCount > 0
                    ? ` — 🔴 ${debtInfo.unpaidCount} ta qarz (${formatMoney(debtInfo.unpaidAmount)})`
                    : '';
                return `<option value="${escapeHtml(tid)}" data-salary="${amount}" data-amount="${amount}" data-payment-type="${escapeHtml(pType)}">${escapeHtml(t.fullName || t.fullname || '')}${escapeHtml(debtText)}</option>`;
            }).join('');
        if (prevVal) teacherSelect.value = prevVal;
    }

    const staffSelect = document.getElementById('paymentStaff');
    if (staffSelect) {
        const prevVal = staffSelect.value;
        staffSelect.innerHTML = `<option value="">Xodim tanlang...</option>` +
            staffData.map(s => {
                const stId = String(s._id || s.id || '');
                const amount = Number(s.paymentAmount ?? s.paymentamount ?? s.salary ?? 0);
                const pType = s.paymentType || s.paymenttype || 'monthly_end';
                const debtInfo = getEntityDebtSummary('staff', stId, s);
                const debtText = debtInfo.unpaidCount > 0
                    ? ` — 🔴 ${debtInfo.unpaidCount} ta qarz (${formatMoney(debtInfo.unpaidAmount)})`
                    : '';
                return `<option value="${escapeHtml(stId)}" data-salary="${amount}" data-amount="${amount}" data-payment-type="${escapeHtml(pType)}">${escapeHtml(s.fullName || s.fullname || '')}${escapeHtml(debtText)}</option>`;
            }).join('');
        if (prevVal) staffSelect.value = prevVal;
    }

    const methodGrid = document.getElementById('paymentMethodGrid');
    if (methodGrid) {
        const currentMethod = document.getElementById('paymentMethod')?.value || 'cash';
        methodGrid.innerHTML = Object.values(PAYMENT_METHODS).map(m => `
            <button type="button" class="payment-method-btn ${m.id === currentMethod ? 'active' : ''}" data-method="${escapeHtml(m.id)}">
                <img src="${escapeHtml(m.icon)}" alt="${escapeHtml(m.name)}"
                     onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='block';">
                <span style="display:none;font-size:1.5rem;">${escapeHtml(m.emoji)}</span>
                <span>${escapeHtml(m.name)}</span>
            </button>
        `).join('');
    }
}

// ═══════════════════════════════════════════════════════════
// ⭐ STATISTIKA + JAMI XARAJATLAR (BUTUN TIYIN HISOBI)
// ═══════════════════════════════════════════════════════════

function getPaymentTransactionDate(payment) {
    const raw = payment?.paidAt || payment?.paidat || payment?.createdAt || payment?.createdat || payment?.date || payment?.timestamp;
    const date = raw ? new Date(raw) : null;
    return date && !isNaN(date.getTime()) ? date : null;
}

function getTransactionPeriodStart(period) {
    const now = new Date();
    if (period === 'today') return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (period === '6months') {
        const start = new Date(now); start.setMonth(start.getMonth() - 6); return start;
    }
    if (period === 'year') {
        const start = new Date(now); start.setFullYear(start.getFullYear() - 1); return start;
    }
    return new Date(now.getFullYear(), now.getMonth(), 1);
}

function renderTransactionCount() {
    const period = document.getElementById('transactionPeriod')?.value || 'month';
    const start = getTransactionPeriodStart(period);
    const now = new Date();
    const allTransactions = [...paymentsData, ...staffPaymentsData];
    const count = allTransactions.filter(payment => {
        const date = getPaymentTransactionDate(payment);
        return date && date >= start && date <= now;
    }).length;
    const countEl = document.getElementById('transactionCount');
    if (countEl) countEl.textContent = `${count.toLocaleString('uz-UZ')} ta`;
}

function renderStats() {
    const totalCount = paymentsData.length + staffPaymentsData.length;
    renderTransactionCount();

    const paidAmount = sumMoney([
        ...paymentsData.filter(isPaidPayment).map(p => p.amount),
        ...staffPaymentsData.filter(isPaidPayment).map(p => p.amount)
    ]);

    const pendingAmount = sumMoney([
        ...paymentsData.filter(p => p.status === 'pending').map(p => p.amount),
        ...staffPaymentsData.filter(p => p.status === 'pending').map(p => p.amount)
    ]);

    const studentFeeAmount = sumMoney(
        paymentsData.filter(p => paymentTypeOf(p) === 'student_fee' && isPaidPayment(p)).map(p => p.amount)
    );

    // Jami xarajatlar: faqat to'langan o'qituvchi + xodim maoshlari.
    // O'quvchi to'lovi (student_fee) va Hisobotlardan qo'shilgan pul
    // (other_income) daromad — xarajatga kirmaydi. Xodim maoshi
    // payments jadvalida staff_salary bo'lib yozilgan bo'lsa ham hisoblanadi,
    // lekin staffpayments dagi o'sha yozuv bilan ikki marta sanalmaydi (id bo'yicha).
    const staffPaymentIds = new Set(staffPaymentsData.map(p => String(p._id || p.id || '')).filter(Boolean));
    const totalExpenseAmount = sumMoney([
        ...paymentsData.filter(p => isPaidPayment(p) &&
            (paymentTypeOf(p) === 'teacher_salary' ||
             (paymentTypeOf(p) === 'staff_salary' && !staffPaymentIds.has(String(p._id || p.id || '')))))
            .map(p => p.amount),
        ...staffPaymentsData.filter(isPaidPayment).map(p => p.amount)
    ]);

    const el1 = document.getElementById('totalPaymentsCount');
    const el2 = document.getElementById('totalPaidAmount');
    const el3 = document.getElementById('totalPendingAmount');
    const el4 = document.getElementById('studentFeeAmount');
    const el5 = document.getElementById('totalExpenseAmount');

    if (el1) el1.textContent = totalCount;
    if (el2) el2.textContent = formatMoney(paidAmount);
    if (el3) el3.textContent = formatMoney(pendingAmount);
    if (el4) el4.textContent = formatMoney(studentFeeAmount);
    if (el5) el5.textContent = formatMoney(totalExpenseAmount);
}

// ═══════════════════════════════════════════════════════════
// ⭐ PROFIL NARXI, "TO'LIQ" TUGMASI, QARZLAR VA SUMMA TEKSHIRUVI
// ═══════════════════════════════════════════════════════════

function getSelectedEntityContext() {
    const type = document.getElementById('paymentType')?.value || 'student_fee';

    if (type === 'student_fee') {
        const selectEl = document.getElementById('paymentStudent');
        const entityId = selectEl?.value || '';
        const opt = selectEl?.options?.[selectEl.selectedIndex];
        const cached = studentsData.find(s => String(s._id || s.id) === String(entityId));
        const expected = Number(
            cached?.paymentAmount ?? cached?.paymentamount ?? cached?.monthlyPayment ?? cached?.monthlypayment ?? opt?.dataset?.amount ?? opt?.dataset?.monthly ?? 0
        );
        const paymentType = cached?.paymentType || cached?.paymenttype || opt?.dataset?.paymentType || 'monthly_end';
        const debtSummary = getEntityDebtSummary('student', entityId, cached);
        return {
            type,
            entityType: 'student',
            entityId,
            label: "O'quvchi to'lovi",
            expected,
            paymentType,
            entity: cached,
            debtSummary
        };
    }

    if (type === 'teacher_salary') {
        const selectEl = document.getElementById('paymentTeacher');
        const entityId = selectEl?.value || '';
        const opt = selectEl?.options?.[selectEl.selectedIndex];
        const cached = teachersData.find(t => String(t._id || t.id) === String(entityId));
        const expected = Number(
            cached?.paymentAmount ?? cached?.paymentamount ?? cached?.salary ?? opt?.dataset?.amount ?? opt?.dataset?.salary ?? 0
        );
        const paymentType = cached?.paymentType || cached?.paymenttype || opt?.dataset?.paymentType || 'monthly_end';
        const debtSummary = getEntityDebtSummary('teacher', entityId, cached);
        return {
            type,
            entityType: 'teacher',
            entityId,
            label: "O'qituvchi maoshi",
            expected,
            paymentType,
            entity: cached,
            debtSummary
        };
    }

    const selectEl = document.getElementById('paymentStaff');
    const entityId = selectEl?.value || '';
    const opt = selectEl?.options?.[selectEl.selectedIndex];
    const cached = staffData.find(s => String(s._id || s.id) === String(entityId));
    const expected = Number(
        cached?.paymentAmount ?? cached?.paymentamount ?? cached?.salary ?? opt?.dataset?.amount ?? opt?.dataset?.salary ?? 0
    );
    const paymentType = cached?.paymentType || cached?.paymenttype || opt?.dataset?.paymentType || 'monthly_end';
    const debtSummary = getEntityDebtSummary('staff', entityId, cached);
    return {
        type: 'staff_salary',
        entityType: 'staff',
        entityId,
        label: 'Xodim maoshi',
        expected,
        paymentType,
        entity: cached,
        debtSummary
    };
}

function getAlreadyPaidForSelectedMonth(ctx, month, excludeEditId) {
    if (!ctx.entityId || !month) return 0;

    if (ctx.type === 'staff_salary') {
        return sumMoney(
            staffPaymentsData
                .filter(p =>
                    String(p.staffId || p.staffid) === String(ctx.entityId) &&
                    String(p.month || '') === String(month) &&
                    p.status === 'paid' &&
                    String(p._id || p.id) !== String(excludeEditId || '')
                )
                .map(p => p.amount)
        );
    }

    if (ctx.type === 'teacher_salary') {
        return sumMoney(
            paymentsData
                .filter(p =>
                    p.paymentType === 'teacher_salary' &&
                    String(p.teacherId || p.teacherid) === String(ctx.entityId) &&
                    String(p.month || '') === String(month) &&
                    p.status === 'paid' &&
                    String(p._id || p.id) !== String(excludeEditId || '')
                )
                .map(p => p.amount)
        );
    }

    return sumMoney(
        paymentsData
            .filter(p =>
                p.paymentType !== 'teacher_salary' &&
                String(p.studentId || p.studentid) === String(ctx.entityId) &&
                String(p.month || '') === String(month) &&
                p.status === 'paid' &&
                String(p._id || p.id) !== String(excludeEditId || '')
            )
            .map(p => p.amount)
    );
}

function updateAmountCheckUI() {
    const infoEl = document.getElementById('amountProfileInfo');
    const amountEl = document.getElementById('paymentAmount');
    const monthEl = document.getElementById('paymentMonth');
    const formEl = document.getElementById('paymentForm');
    if (!infoEl || !amountEl) return;

    const ctx = getSelectedEntityContext();
    if (!ctx.entityId) {
        infoEl.className = 'amount-profile-info';
        infoEl.style.display = 'none';
        infoEl.innerHTML = '';
        return;
    }

    const month = monthEl?.value || '';
    const editId = formEl?.dataset?.editId || '';
    const alreadyPaid = getAlreadyPaidForSelectedMonth(ctx, month, editId);
    const remaining = Math.max(0, fromTiyin(toTiyin(ctx.expected) - toTiyin(alreadyPaid)));
    const typedAmount = toSafeMoney(amountEl.value);
    const roleForLabel = ctx.entityType === 'student' ? 'student' : 'staff';
    const scheduleLabel = formatScheduleLabel(ctx.paymentType, roleForLabel);
    const scheduleTag = `<span class="schedule-type-tag"><i class="fas fa-calendar-check"></i> ${escapeHtml(scheduleLabel)}</span>`;

    const debt = ctx.debtSummary || { unpaidCount: 0, unpaidAmount: 0 };
    let debtHtml = '';
    if (debt.unpaidCount > 0 || debt.unpaidAmount > 0) {
        debtHtml = `
            <div class="amount-debt-alert">
                <div class="amount-debt-alert-row">
                    <span><i class="fas fa-exclamation-circle"></i> Ochiq qarz: <strong>${debt.unpaidCount} ta</strong> (${escapeHtml(formatMoney(debt.unpaidAmount))})</span>
                    ${debt.unpaidAmount > 0 ? `<button type="button" class="btn-apply-debt" data-debt-amount="${debt.unpaidAmount}">Qarzlarni to'lash (${escapeHtml(formatMoney(debt.unpaidAmount))})</button>` : ''}
                </div>
                <div class="amount-debt-note">To'lov "✅ To'langan" holatida saqlansa, eng eski qarzdan boshlab avtomatik yopiladi.</div>
            </div>
        `;
    }

    if (ctx.expected <= 0) {
        infoEl.className = 'amount-profile-info visible';
        infoEl.style.display = 'block';
        infoEl.innerHTML = `
            <div><i class="fas fa-info-circle"></i> ${escapeHtml(ctx.label)} profilida narx/maosh belgilanmagan. ${scheduleTag}</div>
            ${debtHtml}
        `;
        return;
    }

    const cmp = comparePaymentAmounts(typedAmount, ctx.expected);
    let boxClass = 'amount-profile-info visible';
    let statusMsg = `Profil narxi: <strong>${escapeHtml(formatMoney(ctx.expected))}</strong> ${scheduleTag}`;

    if (typedAmount > 0) {
        if (cmp.status === 'exact') {
            boxClass += ' exact';
            statusMsg = `<i class="fas fa-check-circle"></i> <strong>To'liq summa!</strong> (Profil narxi: ${escapeHtml(formatMoney(ctx.expected))}) ${scheduleTag}`;
        } else if (cmp.status === 'underpaid') {
            boxClass += ' underpaid';
            statusMsg = `<i class="fas fa-exclamation-triangle"></i> Profil narxidan <strong>${escapeHtml(formatMoney(cmp.absDiff))} kam</strong> (Profil: ${escapeHtml(formatMoney(ctx.expected))}) ${scheduleTag}`;
        } else if (cmp.status === 'overpaid') {
            boxClass += ' overpaid';
            statusMsg = `<i class="fas fa-info-circle"></i> Profil narxidan <strong>${escapeHtml(formatMoney(cmp.absDiff))} ko'p</strong> (Profil: ${escapeHtml(formatMoney(ctx.expected))}) ${scheduleTag}`;
        }
    }

    let subHtml = '';
    if (alreadyPaid > 0 && ctx.paymentType !== 'daily') {
        subHtml = `
            <div class="info-sub">
                <span>${escapeHtml(month)} uchun to'langan: <strong>${escapeHtml(formatMoney(alreadyPaid))}</strong> | Qoldiq: <strong>${escapeHtml(formatMoney(remaining))}</strong></span>
                ${remaining > 0 ? `<button type="button" class="btn-apply-remaining" data-remaining="${remaining}">Qoldiqni qo'yish (${escapeHtml(formatMoney(remaining))})</button>` : ''}
            </div>
        `;
    }

    infoEl.className = boxClass;
    infoEl.style.display = 'block';
    infoEl.innerHTML = `<div>${statusMsg}</div>${subHtml}${debtHtml}`;
}

async function handleFillFullAmount() {
    const btn = document.getElementById('fillFullAmountBtn');
    const amountEl = document.getElementById('paymentAmount');
    if (!amountEl) return;

    const ctx = getSelectedEntityContext();
    if (!ctx.entityId) {
        showError("Avval o'quvchi, o'qituvchi yoki xodimni tanlang!");
        return;
    }

    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    }

    try {
        let liveExpected = ctx.expected;

        // Eng so'nggi profil ma'lumotini API dan tekshirib olamiz
        try {
            if (ctx.type === 'student_fee' && typeof API.getStudent === 'function') {
                const res = await API.getStudent(ctx.entityId);
                if (res?.success && res.data) {
                    liveExpected = Number(
                        res.data.paymentAmount ?? res.data.paymentamount ?? res.data.monthlyPayment ?? res.data.monthlypayment ?? liveExpected
                    );
                    const idx = studentsData.findIndex(s => String(s._id || s.id) === String(ctx.entityId));
                    if (idx >= 0) studentsData[idx] = { ...studentsData[idx], ...res.data };
                    const tId = res.data.teacherId || res.data.teacherid;
                    const teacherSelect = document.getElementById('paymentTeacher');
                    if (tId && teacherSelect && !teacherSelect.value) teacherSelect.value = tId;
                }
            } else if (ctx.type === 'teacher_salary' && typeof API.getTeacher === 'function') {
                const res = await API.getTeacher(ctx.entityId);
                if (res?.success && res.data) {
                    liveExpected = Number(
                        res.data.paymentAmount ?? res.data.paymentamount ?? res.data.salary ?? liveExpected
                    );
                    const idx = teachersData.findIndex(t => String(t._id || t.id) === String(ctx.entityId));
                    if (idx >= 0) teachersData[idx] = { ...teachersData[idx], ...res.data };
                }
            } else if (ctx.type === 'staff_salary' && typeof API.getStaffMember === 'function') {
                const res = await API.getStaffMember(ctx.entityId);
                if (res?.success && res.data) {
                    liveExpected = Number(
                        res.data.paymentAmount ?? res.data.paymentamount ?? res.data.salary ?? liveExpected
                    );
                    const idx = staffData.findIndex(s => String(s._id || s.id) === String(ctx.entityId));
                    if (idx >= 0) staffData[idx] = { ...staffData[idx], ...res.data };
                }
            }
        } catch (fetchErr) {
            console.warn('Profil narxini yangilashda kesh ishlatildi:', fetchErr?.message);
        }

        if (!Number.isFinite(liveExpected) || liveExpected <= 0) {
            showWarning("Tanlangan profil uchun to'lov narxi/maosh kiritilmagan!");
            updateAmountCheckUI();
            return;
        }

        amountEl.value = toSafeMoney(liveExpected);
        updateAmountCheckUI();
        showSuccess(`To'liq summa qo'yildi: ${formatMoney(liveExpected)}`);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origHtml;
        }
    }
}

// ═══════════════════════════════════════════════════════════
// ⭐ REJALASHTIRILGAN TO'LOV ("KUTILMOQDA") BOSHQARUVI
// ═══════════════════════════════════════════════════════════

function toggleScheduledGroup(forceStatus) {
    const statusSelect = document.getElementById('paymentStatus');
    const schedGroup = document.getElementById('scheduledPaymentGroup');
    const dateInput = document.getElementById('paymentScheduledDate');
    const timeInput = document.getElementById('paymentScheduledTime');
    if (!statusSelect || !schedGroup) return;

    const status = forceStatus || statusSelect.value;
    const isPending = status === 'pending';

    schedGroup.style.display = isPending ? 'block' : 'none';

    if (isPending) {
        if (dateInput && !dateInput.value) {
            const def = new Date(Date.now() + 60 * 60 * 1000);
            dateInput.value = toLocalDateInputValue(def);
        }
        if (timeInput && !timeInput.value) {
            const def = new Date(Date.now() + 60 * 60 * 1000);
            timeInput.value = toLocalTimeInputValue(def);
        }
        updateScheduledPreview();
    }
}

function applyScheduledPreset(preset) {
    const dateInput = document.getElementById('paymentScheduledDate');
    const timeInput = document.getElementById('paymentScheduledTime');
    if (!dateInput || !timeInput) return;

    const target = new Date();
    if (preset === '+10m' || preset === '10m') {
        target.setMinutes(target.getMinutes() + 10);
    } else if (preset === '+1h' || preset === '1h') {
        target.setHours(target.getHours() + 1);
    } else if (preset === 'tomorrow9' || preset === 'tomorrow_9' || preset === 'tomorrow') {
        target.setDate(target.getDate() + 1);
        target.setHours(9, 0, 0, 0);
    } else if (preset === 'nextMonth1' || preset === 'next_month_1' || preset === 'next_month') {
        target.setMonth(target.getMonth() + 1, 1);
        target.setHours(9, 0, 0, 0);
    }

    dateInput.value = toLocalDateInputValue(target);
    timeInput.value = toLocalTimeInputValue(target);
    updateScheduledPreview();
}

function getScheduledDateObject() {
    const dateVal = document.getElementById('paymentScheduledDate')?.value || '';
    const timeValRaw = document.getElementById('paymentScheduledTime')?.value || '09:00:00';
    if (!dateVal) return null;

    const normalizedTime = timeValRaw.length === 5 ? `${timeValRaw}:00` : timeValRaw;
    const d = new Date(`${dateVal}T${normalizedTime}`);
    return isNaN(d.getTime()) ? null : d;
}

function updateScheduledPreview() {
    const previewEl = document.getElementById('scheduledPreview');
    if (!previewEl) return;

    const d = getScheduledDateObject();
    if (!d) {
        previewEl.textContent = "Rejalashtirilgan sana va vaqtni kiriting.";
        return;
    }

    const diffMs = d.getTime() - Date.now();
    const formatted = formatDateTimeFull(d.toISOString());
    if (diffMs <= 0) {
        previewEl.innerHTML = `<i class="fas fa-bolt"></i> Belgilangan vaqt (<strong>${escapeHtml(formatted)}</strong>) yetib kelgan — saqlanganda darhol to'langan holatga o'tadi.`;
    } else {
        const mins = Math.ceil(diffMs / 60000);
        const hours = Math.floor(mins / 60);
        const remMins = mins % 60;
        const leftTxt = hours >= 24
            ? `${Math.floor(hours / 24)} kun ${hours % 24} soat`
            : (hours > 0 ? `${hours} soat ${remMins} daqiqa` : `${mins} daqiqa`);
        previewEl.innerHTML = `<i class="fas fa-clock"></i> Avtomatik ijro vaqti: <strong>${escapeHtml(formatted)}</strong> (${escapeHtml(leftTxt)} dan keyin)`;
    }
}

// ═══════════════════════════════════════════════════════════
// ⭐ RENDER — XODIM TO'LOVLARI
// ═══════════════════════════════════════════════════════════

function getSectionView(payments, section) {
    const state = paymentSectionState[section] || { search: '', pageSize: '10' };
    const query = String(state.search || '').toLowerCase().trim();
    let result = Array.isArray(payments) ? payments.slice() : [];
    if (query) {
        result = result.filter(p => {
            const values = section === 'staff'
                ? [p.staffName, p.note, p.month, p.paymentMethod, p.status]
                : section === 'student'
                    ? [p.studentName, p.teacherName, p.note, p.month, p.paymentMethod, p.status]
                    : section === 'other'
                        ? [p.amount, formatMoney(p.amount || 0), p.note, p.month, p.paymentMethod,
                           PAYMENT_METHODS[p.paymentMethod]?.name, p.status,
                           formatDateTimeFull(p.paidAt || p.createdAt), p.paidAt, p.createdAt]
                        : [p.teacherName, p.note, p.month, p.paymentMethod, p.status];
            return values.some(v => String(v || '').toLowerCase().includes(query));
        });
    }
    const limit = state.pageSize === 'all' ? result.length : Math.max(1, Number(state.pageSize) || 10);
    return { all: result, visible: result.slice(0, limit) };
}

function updateSectionCount(id, total, visible) {
    const el = document.getElementById(id);
    if (el) el.textContent = total === visible ? `${total} ta` : `${visible}/${total} ta`;
}

function renderStaffPayments(payments) {
    const tbody = document.getElementById('staffPaymentsBody');
    const countBadge = document.getElementById('staffPaymentsCount');
    if (!tbody) return;

    const sectionView = getSectionView(payments, 'staff');
    const visiblePayments = sectionView.visible;
    updateSectionCount('staffPaymentsCount', sectionView.all.length, visiblePayments.length);

    if (!visiblePayments || visiblePayments.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="payments-empty"><i class="fas fa-money-bill-wave"></i><p>To'lovlar mavjud emas</p></td></tr>`;
        if (countBadge) countBadge.textContent = '0 ta';
        return;
    }

    if (countBadge) countBadge.textContent = `${sectionView.all.length} ta`;

    tbody.innerHTML = visiblePayments.map(payment => {
        const statusClass = getStatusClass(payment.status);
        const statusLabel = formatStatus(payment.status);
        const paidAt = formatDateTimeFull(payment.paidAt || payment.createdAt);
        const staffName = escapeHtml(payment.staffName || "Noma'lum");
        const amount = escapeHtml(formatMoney(payment.amount || 0));
        const month = escapeHtml(payment.month || '-');
        const sid = escapeHtml(payment.staffId || payment.staffid || '');
        const pid = escapeHtml(payment._id || payment.id || '');
        const checkBadge = renderAmountCheckBadge(payment);
        const schedSub = renderScheduleSubInfo(payment);

        return `
            <tr>
                <td><strong>${staffName}</strong></td>
                <td>
                    <div>${amount}</div>
                    ${checkBadge}
                </td>
                <td>${month}</td>
                <td>
                    <span class="payment-status-badge ${statusClass}">${statusLabel}</span>
                    ${schedSub}
                </td>
                <td>${renderPaymentMethodDisplay(payment.paymentMethod)}</td>
                <td>${escapeHtml(paidAt)}</td>
                <td>
                    <div class="actions-container">
                        <button type="button" class="btn-icon-action edit" onclick="editStaffPayment('${sid}', '${pid}')" title="Tahrirlash">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button type="button" class="btn-icon-action delete" onclick="deleteStaffPayment('${sid}', '${pid}')" title="O'chirish">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// ═══════════════════════════════════════════════════════════
// ⭐ RENDER — O'QUVCHI/O'QITUVCHI TO'LOVLARI
// ═══════════════════════════════════════════════════════════

function renderPayments(payments) {
    const studentPayments = (payments || []).filter(p => paymentTypeOf(p) === 'student_fee');
    const teacherPayments = (payments || []).filter(p => paymentTypeOf(p) === 'teacher_salary');
    const otherPayments = (payments || []).filter(p => paymentTypeOf(p) === 'other_income');

    renderStudentPayments(studentPayments);
    renderTeacherPayments(teacherPayments);
    renderOtherPayments(otherPayments);
}

function renderOtherPayments(payments) {
    const tbody = document.getElementById('otherPaymentsBody');
    const countBadge = document.getElementById('otherPaymentsCount');
    if (!tbody) return;
    const sorted = (payments || []).slice().sort((a, b) => new Date(b.paidAt || b.createdAt || 0) - new Date(a.paidAt || a.createdAt || 0));
    const sectionView = getSectionView(sorted, 'other');
    const list = sectionView.visible;
    updateSectionCount('otherPaymentsCount', sectionView.all.length, list.length);
    if (!list.length) {
        const searching = String(paymentSectionState.other.search || '').trim();
        tbody.innerHTML = searching
            ? `<tr><td colspan="5" class="payments-empty"><i class="fas fa-search"></i><p>Topilmadi</p><p class="sub">Qidiruvga mos boshqa to'lov yo'q</p></td></tr>`
            : `<tr><td colspan="5" class="payments-empty"><i class="fas fa-plus-circle"></i><p>Ma'lumot yo'q</p><p class="sub">Hisobotlardan pul qo'shsangiz, shu yerda chiqadi</p></td></tr>`;
        return;
    }
    tbody.innerHTML = list.map(payment => {
        const pid = escapeHtml(payment._id || payment.id || '');
        return `<tr>
            <td><strong style="color:var(--color-success,#34c759);">+${escapeHtml(formatMoney(payment.amount || 0))}</strong></td>
            <td>${renderPaymentMethodDisplay(payment.paymentMethod)}</td>
            <td>${escapeHtml(payment.note || '-')}</td>
            <td>${escapeHtml(formatDateTimeFull(payment.paidAt || payment.createdAt))}</td>
            <td><div class="actions-container">
                <button type="button" class="btn-icon-action edit" onclick="editOtherPayment('${pid}')" title="Tahrirlash"><i class="fas fa-edit"></i></button>
                <button type="button" class="btn-icon-action delete" onclick="deletePayment('${pid}')" title="O'chirish"><i class="fas fa-trash"></i></button>
            </div></td>
        </tr>`;
    }).join('');
}

async function editOtherPayment(id) {
    const payment = paymentsData.find(p => String(p._id || p.id) === String(id));
    if (!payment) return;
    const amountStr = window.prompt ? null : null; // native prompt ishlamaydi — appPrompt ishlatiladi
    let newAmount = null, newNote = null, newMethod = null;
    if (typeof appPrompt === 'function') {
        newAmount = await appPrompt('Yangi summa (so\'m):', String(payment.amount || ''));
        if (newAmount === null) return;
        newNote = await appPrompt('Izoh:', payment.note || '');
        if (newNote === null) return;
        const methodIds = Object.keys(PAYMENT_METHODS).join('/');
        newMethod = await appPrompt("To'lov usuli (" + methodIds + '):', payment.paymentMethod || 'cash');
        if (newMethod === null) return;
    } else { showError('Tahrirlash mavjud emas'); return; }
    const amount = Number(String(newAmount).replace(/\s+/g, '').replace(',', '.'));
    if (!(amount > 0)) { showError('Summa 0 dan katta bo\'lishi kerak!'); return; }
    let methodId = String(newMethod || 'cash').trim().toLowerCase().replace(/[\s_-]+/g, '');
    const methodAliases = { naqdpul: 'cash', naqd: 'cash', google: 'googlepay', apple: 'applepay', boshqa: 'other' };
    if (methodAliases[methodId]) methodId = methodAliases[methodId];
    if (!PAYMENT_METHODS[methodId]) { showError("To'lov usuli noto'g'ri! Masalan: googlepay"); return; }
    try {
        const data = await API.updatePayment(id, { amount, note: newNote, status: 'paid', paymentMethod: methodId });
        if (data.success) { showSuccess('Yangilandi!'); await loadData(); }
        else showError(data.message || 'Xatolik!');
    } catch (e) { showError('Tarmoq xatosi!'); }
}

function renderStudentPayments(payments) {
    const tbody = document.getElementById('studentPaymentsBody');
    const countBadge = document.getElementById('studentPaymentsCount');
    if (!tbody) return;

    const sectionView = getSectionView(payments, 'student');
    const visiblePayments = sectionView.visible;
    updateSectionCount('studentPaymentsCount', sectionView.all.length, visiblePayments.length);

    if (!visiblePayments || visiblePayments.length === 0) {
        tbody.innerHTML = paymentsLoadError
            ? `<tr><td colspan="8" class="payments-empty"><i class="fas fa-exclamation-triangle"></i><p>Yuklab bo'lmadi</p><p class="sub">${escapeHtml(paymentsLoadError)} — sahifani yangilang</p></td></tr>`
            : `<tr><td colspan="8" class="payments-empty"><i class="fas fa-user-graduate"></i><p>Ma'lumot yo'q</p><p class="sub">O'quvchi to'lovlari mavjud emas</p></td></tr>`;
        if (countBadge) countBadge.textContent = '0 ta';
        return;
    }

    if (countBadge) countBadge.textContent = `${sectionView.all.length} ta`;

    tbody.innerHTML = visiblePayments.map(payment => {
        const statusClass = getStatusClass(payment.status);
        const statusLabel = formatStatus(payment.status);
        const paidAt = formatDateTimeFull(payment.paidAt || payment.createdAt);
        const studentName = escapeHtml(payment.studentName || payment.studentname || studentsData.find(x => String(x._id || x.id) === String(payment.studentId || payment.studentid))?.fullName || studentsData.find(x => String(x._id || x.id) === String(payment.studentId || payment.studentid))?.fullname || "Noma'lum");
        const teacherName = escapeHtml(payment.teacherName || payment.teachername || teachersData.find(x => String(x._id || x.id) === String(payment.teacherId || payment.teacherid))?.fullName || teachersData.find(x => String(x._id || x.id) === String(payment.teacherId || payment.teacherid))?.fullname || '-');
        const amount = escapeHtml(formatMoney(payment.amount || 0));
        const month = escapeHtml(payment.month || '-');
        const pid = escapeHtml(payment._id || payment.id || '');
        const checkBadge = renderAmountCheckBadge(payment);
        const schedSub = renderScheduleSubInfo(payment);

        return `
            <tr>
                <td><strong>${studentName}</strong></td>
                <td>${teacherName}</td>
                <td>
                    <div>${amount}</div>
                    ${checkBadge}
                </td>
                <td>${month}</td>
                <td>
                    <span class="payment-status-badge ${statusClass}">${statusLabel}</span>
                    ${schedSub}
                </td>
                <td>${renderPaymentMethodDisplay(payment.paymentMethod)}</td>
                <td>${escapeHtml(paidAt)}</td>
                <td>
                    <div class="actions-container">
                        <button type="button" class="btn-icon-action edit" onclick="editPayment('${pid}')" title="Tahrirlash">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button type="button" class="btn-icon-action delete" onclick="deletePayment('${pid}')" title="O'chirish">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function renderTeacherPayments(payments) {
    const tbody = document.getElementById('teacherPaymentsBody');
    const countBadge = document.getElementById('teacherPaymentsCount');
    if (!tbody) return;

    const sectionView = getSectionView(payments, 'teacher');
    const visiblePayments = sectionView.visible;
    updateSectionCount('teacherPaymentsCount', sectionView.all.length, visiblePayments.length);

    if (!visiblePayments || visiblePayments.length === 0) {
        tbody.innerHTML = paymentsLoadError
            ? `<tr><td colspan="7" class="payments-empty"><i class="fas fa-exclamation-triangle"></i><p>Yuklab bo'lmadi</p><p class="sub">${escapeHtml(paymentsLoadError)} — sahifani yangilang</p></td></tr>`
            : `<tr><td colspan="7" class="payments-empty"><i class="fas fa-chalkboard-teacher"></i><p>Ma'lumot yo'q</p><p class="sub">O'qituvchi maoshlari mavjud emas</p></td></tr>`;
        if (countBadge) countBadge.textContent = '0 ta';
        return;
    }

    if (countBadge) countBadge.textContent = `${sectionView.all.length} ta`;

    tbody.innerHTML = visiblePayments.map(payment => {
        const statusClass = getStatusClass(payment.status);
        const statusLabel = formatStatus(payment.status);
        const paidAt = formatDateTimeFull(payment.paidAt || payment.createdAt);
        const teacherName = escapeHtml(payment.teacherName || payment.teachername || teachersData.find(x => String(x._id || x.id) === String(payment.teacherId || payment.teacherid))?.fullName || teachersData.find(x => String(x._id || x.id) === String(payment.teacherId || payment.teacherid))?.fullname || "Noma'lum");
        const amount = escapeHtml(formatMoney(payment.amount || 0));
        const month = escapeHtml(payment.month || '-');
        const pid = escapeHtml(payment._id || payment.id || '');
        const checkBadge = renderAmountCheckBadge(payment);
        const schedSub = renderScheduleSubInfo(payment);

        return `
            <tr>
                <td><strong>${teacherName}</strong></td>
                <td>
                    <div>${amount}</div>
                    ${checkBadge}
                </td>
                <td>${month}</td>
                <td>
                    <span class="payment-status-badge ${statusClass}">${statusLabel}</span>
                    ${schedSub}
                </td>
                <td>${renderPaymentMethodDisplay(payment.paymentMethod)}</td>
                <td>${escapeHtml(paidAt)}</td>
                <td>
                    <div class="actions-container">
                        <button type="button" class="btn-icon-action edit" onclick="editPayment('${pid}')" title="Tahrirlash">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button type="button" class="btn-icon-action delete" onclick="deletePayment('${pid}')" title="O'chirish">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// ═══════════════════════════════════════════════════════════
// ⭐ MODAL — TO'LOV QO'SHISH (YANGI)
// ═══════════════════════════════════════════════════════════

function openPaymentModal() {
    const modal = document.getElementById('paymentModal');
    const form = document.getElementById('paymentForm');
    const modalTitle = document.getElementById('modalTitle');
    if (!modal || !form) return;

    ensurePaymentEnhancementUI();

    form.dataset.editId = '';
    form.dataset.editStaffId = '';
    form.reset();

    document.getElementById('paymentType').value = 'student_fee';
    document.getElementById('paymentMethod').value = 'cash';
    document.getElementById('paymentStatus').value = 'paid';

    const now = new Date();
    document.getElementById('paymentPaidAt').value = toLocalDateTimeString(now);
    const pad = (n) => String(n).padStart(2, '0');
    document.getElementById('paymentMonth').value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;

    document.querySelectorAll('.payment-type-btn').forEach(btn => {
        btn.disabled = false;
        btn.classList.toggle('active', btn.dataset.type === 'student_fee');
    });

    document.querySelectorAll('.payment-method-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.method === 'cash');
    });

    updateSelectVisibility('student_fee');
    toggleScheduledGroup('paid');
    updateAmountCheckUI();

    if (modalTitle) modalTitle.innerHTML = `<i class="fas fa-money-bill-wave"></i> To'lov qo'shish`;

    const submitBtn = document.getElementById('modalSubmit');
    if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
    }

    modal.classList.add('active');
}

// ═══════════════════════════════════════════════════════════
// ⭐ MODAL — YOPISH
// ═══════════════════════════════════════════════════════════

function closeModal() {
    const modal = document.getElementById('paymentModal');
    const form = document.getElementById('paymentForm');
    if (modal) modal.classList.remove('active');
    if (form) {
        form.dataset.editId = '';
        form.dataset.editStaffId = '';
        form.reset();
    }
    toggleScheduledGroup('paid');
    const infoEl = document.getElementById('amountProfileInfo');
    if (infoEl) {
        infoEl.className = 'amount-profile-info';
        infoEl.style.display = 'none';
        infoEl.innerHTML = '';
    }
}

function updateSelectVisibility(type) {
    const studentGroup = document.getElementById('studentSelectGroup');
    const teacherGroup = document.getElementById('teacherSelectGroup');
    const staffGroup = document.getElementById('staffSelectGroup');
    if (!studentGroup || !teacherGroup || !staffGroup) return;

    if (type === 'student_fee') {
        studentGroup.style.display = 'block';
        teacherGroup.style.display = 'block';
        staffGroup.style.display = 'none';
    } else if (type === 'teacher_salary') {
        studentGroup.style.display = 'none';
        teacherGroup.style.display = 'block';
        staffGroup.style.display = 'none';
    } else if (type === 'staff_salary') {
        studentGroup.style.display = 'none';
        teacherGroup.style.display = 'none';
        staffGroup.style.display = 'block';
    }
}

// ═══════════════════════════════════════════════════════════
// ⭐ SAQLASH — CREATE + UPDATE (BITTA FORMA + AVTO QARZ YOPISH)
// ═══════════════════════════════════════════════════════════

// Bitta amal — bitta API chaqiruvi: ikki marta bosish/Enter ikkinchi
// POST/PUT/DELETE yubormaydi.
let paymentSubmitInFlight = false;
const paymentDeleteInFlight = new Set();

// Server javobidagi qatorni lokal ro'yxatga darhol qo'llash: ro'yxat,
// bo'lim sanoqlari va summary kartalar loadData tugashini kutmasdan
// yangilanadi, loadData keyin server holati bilan solishtiradi.
function upsertLocalPayment(list, row) {
    if (!row) return;
    const id = String(row._id || row.id || '');
    if (!id) return;
    const idx = list.findIndex(p => String(p._id || p.id) === id);
    if (idx >= 0) list[idx] = { ...list[idx], ...row };
    else list.unshift(row);
}
function removeLocalPayment(list, id) {
    const idx = list.findIndex(p => String(p._id || p.id) === String(id));
    if (idx >= 0) list.splice(idx, 1);
}
function renderPaymentsNow() {
    renderStats();
    filterPayments();
}

async function handlePaymentSubmit(e) {
    e.preventDefault();
    if (paymentSubmitInFlight) return;

    const form = e.target;
    const editId = form.dataset.editId || null;
    const editStaffId = form.dataset.editStaffId || null;

    const type = document.getElementById('paymentType').value;
    const amount = toSafeMoney(document.getElementById('paymentAmount').value);
    const month = document.getElementById('paymentMonth').value;
    const paidAtLocal = document.getElementById('paymentPaidAt').value;
    const paymentMethod = document.getElementById('paymentMethod').value;
    const status = document.getElementById('paymentStatus').value;
    const note = (document.getElementById('paymentNote').value || '').trim();

    if (!amount || amount <= 0) { showError("Summa 0 dan katta bo'lishi kerak!"); return; }
    if (!month) { showError('Oy tanlanishi kerak!'); return; }
    if (!paymentMethod) { showError("To'lov usulini tanlang!"); return; }

    let scheduledAtISO = null;
    if (status === 'pending') {
        const schedDate = getScheduledDateObject();
        if (!schedDate) {
            showError("Kutilmoqda holati uchun rejalashtirilgan sana va vaqtni kiriting!");
            return;
        }
        scheduledAtISO = schedDate.toISOString();
    }

    let paidAtISO;
    try {
        const baseDate = paidAtLocal ? new Date(paidAtLocal) : (scheduledAtISO ? new Date(scheduledAtISO) : new Date());
        if (isNaN(baseDate.getTime())) throw new Error('Invalid date');
        paidAtISO = baseDate.toISOString();
    } catch (err) {
        showError("To'lov sanasi xato!");
        return;
    }

    let studentId = null;
    let teacherId = null;
    let staffId = editStaffId || null;

    if (!editId) {
        if (type === 'student_fee') {
            studentId = document.getElementById('paymentStudent').value;
            teacherId = document.getElementById('paymentTeacher').value;
            if (!studentId) { showError("O'quvchi tanlanishi kerak!"); return; }
            if (!teacherId) { showError("O'qituvchi tanlanishi kerak!"); return; }
        } else if (type === 'teacher_salary') {
            teacherId = document.getElementById('paymentTeacher').value;
            if (!teacherId) { showError("O'qituvchi tanlanishi kerak!"); return; }
        } else if (type === 'staff_salary') {
            staffId = document.getElementById('paymentStaff').value;
            if (!staffId) { showError('Xodim tanlanishi kerak!'); return; }
        }
    }

    const ctxBeforeSave = getSelectedEntityContext();
    const hadOpenDebts = (ctxBeforeSave.debtSummary?.unpaidCount || 0) > 0;

    const submitBtn = document.getElementById('modalSubmit');
    paymentSubmitInFlight = true;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';

    try {
        let result;

        if (editId && editStaffId) {
            const body = {
                amount,
                month,
                paymentMethod,
                status,
                note,
                paidAt: paidAtISO,
                scheduledAt: scheduledAtISO
            };
            result = await API.updateStaffPayment(editStaffId, editId, body);
            if (result.success) {
                upsertLocalPayment(staffPaymentsData, result.data);
                renderPaymentsNow();
                closeModal();
                showSuccess(
                    status === 'paid' && hadOpenDebts
                        ? "Xodim to'lovi yangilandi va ochiq qarzlar eng eskisidan boshlab yopildi!"
                        : "Xodim to'lovi yangilandi!"
                );
                await loadData();
            } else {
                showError(result.message || 'Xatolik!');
            }
        } else if (editId) {
            const body = {
                amount,
                month,
                paymentMethod,
                status,
                note,
                paidAt: paidAtISO,
                scheduledAt: scheduledAtISO
            };
            result = await API.updatePayment(editId, body);
            if (result.success) {
                upsertLocalPayment(paymentsData, result.data);
                renderPaymentsNow();
                closeModal();
                showSuccess(
                    status === 'paid' && hadOpenDebts
                        ? "To'lov yangilandi va ochiq qarzlar eng eskisidan boshlab yopildi!"
                        : "To'lov yangilandi!"
                );
                await loadData();
            } else {
                showError(result.message || 'Xatolik!');
            }
        } else {
            if (type === 'staff_salary') {
                result = await API.createStaffPayment(staffId, {
                    amount,
                    month,
                    paymentMethod,
                    status,
                    note,
                    paidAt: paidAtISO,
                    scheduledAt: scheduledAtISO
                });
            } else {
                result = await API.createPayment({
                    studentId,
                    teacherId,
                    amount,
                    month,
                    status,
                    note,
                    paymentType: type,
                    paymentMethod,
                    paidAt: paidAtISO,
                    scheduledAt: scheduledAtISO
                });
            }

            if (result.success) {
                upsertLocalPayment(type === 'staff_salary' ? staffPaymentsData : paymentsData, result.data);
                renderPaymentsNow();
                closeModal();
                if (result.warning) {
                    showError(result.warning);
                } else if (status === 'pending' && scheduledAtISO) {
                    showSuccess("Rejalashtirilgan to'lov saqlandi!");
                } else if (status === 'paid' && hadOpenDebts) {
                    showSuccess("To'lov qo'shildi va eng eski qarzdan boshlab avtomatik yopildi!");
                } else {
                    showSuccess("To'lov muvaffaqiyatli qo'shildi!");
                }
                await loadData();
            } else {
                showError(result.message || 'Xatolik yuz berdi!');
            }
        }
    } catch (error) {
        console.error('❌ Saqlash xatosi:', error);
        showError('Tarmoq xatosi!');
    } finally {
        paymentSubmitInFlight = false;
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
        }
    }
}

// ═══════════════════════════════════════════════════════════
// ⭐ TAHRIRLASH — O'QUVCHI/O'QITUVCHI VA XODIM (MODALDA)
// ═══════════════════════════════════════════════════════════

async function editPayment(id) {
    const payment = paymentsData.find(p => String(p._id || p.id) === String(id));
    if (!payment) { showError("To'lov topilmadi!"); return; }

    const modal = document.getElementById('paymentModal');
    const form = document.getElementById('paymentForm');
    const modalTitle = document.getElementById('modalTitle');
    if (!modal || !form) return;

    ensurePaymentEnhancementUI();

    form.dataset.editId = String(payment._id || payment.id);
    form.dataset.editStaffId = '';

    const pType = payment.paymentType || 'student_fee';
    document.getElementById('paymentType').value = pType;
    document.getElementById('paymentAmount').value = payment.amount || 0;
    document.getElementById('paymentMonth').value = payment.month || '';
    document.getElementById('paymentPaidAt').value = toLocalDateTimeString(
        new Date(payment.paidAt || payment.createdAt || Date.now())
    );
    document.getElementById('paymentMethod').value = payment.paymentMethod || 'cash';
    document.getElementById('paymentStatus').value = payment.status || 'paid';
    document.getElementById('paymentNote').value = payment.note || '';

    updateSelectVisibility(pType);

    if (payment.studentId) document.getElementById('paymentStudent').value = payment.studentId;
    if (payment.teacherId) document.getElementById('paymentTeacher').value = payment.teacherId;

    document.querySelectorAll('.payment-type-btn').forEach(btn => {
        btn.disabled = true;
        btn.classList.toggle('active', btn.dataset.type === pType);
    });

    document.querySelectorAll('.payment-method-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.method === (payment.paymentMethod || 'cash'));
    });

    const schedRaw = payment.scheduledAt || payment.scheduledat;
    if (schedRaw) {
        const sd = new Date(schedRaw);
        if (!isNaN(sd.getTime())) {
            const di = document.getElementById('paymentScheduledDate');
            const ti = document.getElementById('paymentScheduledTime');
            if (di) di.value = toLocalDateInputValue(sd);
            if (ti) ti.value = toLocalTimeInputValue(sd);
        }
    }

    toggleScheduledGroup(payment.status || 'paid');
    updateAmountCheckUI();

    if (modalTitle) modalTitle.innerHTML = `<i class="fas fa-edit"></i> To'lovni tahrirlash`;

    const submitBtn = document.getElementById('modalSubmit');
    if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
    }

    modal.classList.add('active');
}

async function editStaffPayment(staffId, paymentId) {
    const payment = staffPaymentsData.find(p => String(p._id || p.id) === String(paymentId));
    if (!payment) { showError("To'lov topilmadi!"); return; }

    const modal = document.getElementById('paymentModal');
    const form = document.getElementById('paymentForm');
    const modalTitle = document.getElementById('modalTitle');
    if (!modal || !form) return;

    ensurePaymentEnhancementUI();

    form.dataset.editId = String(payment._id || payment.id);
    form.dataset.editStaffId = String(staffId || payment.staffId || payment.staffid || '');

    document.getElementById('paymentType').value = 'staff_salary';
    document.getElementById('paymentAmount').value = payment.amount || 0;
    document.getElementById('paymentMonth').value = payment.month || '';
    document.getElementById('paymentPaidAt').value = toLocalDateTimeString(
        new Date(payment.paidAt || payment.createdAt || Date.now())
    );
    document.getElementById('paymentMethod').value = payment.paymentMethod || 'cash';
    document.getElementById('paymentStatus').value = payment.status || 'paid';
    document.getElementById('paymentNote').value = payment.note || '';

    updateSelectVisibility('staff_salary');

    const staffSelect = document.getElementById('paymentStaff');
    if (staffSelect) staffSelect.value = form.dataset.editStaffId;

    document.querySelectorAll('.payment-type-btn').forEach(btn => {
        btn.disabled = true;
        btn.classList.toggle('active', btn.dataset.type === 'staff_salary');
    });

    document.querySelectorAll('.payment-method-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.method === (payment.paymentMethod || 'cash'));
    });

    const schedRaw = payment.scheduledAt || payment.scheduledat;
    if (schedRaw) {
        const sd = new Date(schedRaw);
        if (!isNaN(sd.getTime())) {
            const di = document.getElementById('paymentScheduledDate');
            const ti = document.getElementById('paymentScheduledTime');
            if (di) di.value = toLocalDateInputValue(sd);
            if (ti) ti.value = toLocalTimeInputValue(sd);
        }
    }

    toggleScheduledGroup(payment.status || 'paid');
    updateAmountCheckUI();

    if (modalTitle) modalTitle.innerHTML = `<i class="fas fa-edit"></i> Xodim to'lovini tahrirlash`;

    const submitBtn = document.getElementById('modalSubmit');
    if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
    }

    modal.classList.add('active');
}

// ═══════════════════════════════════════════════════════════
// ⭐ O'CHIRISH
// ═══════════════════════════════════════════════════════════

async function deletePayment(id) {
    const key = 'payment:' + id;
    if (paymentDeleteInFlight.has(key)) return;
    paymentDeleteInFlight.add(key);
    try {
        if (!(await appConfirm("Haqiqatan ham bu to'lovni o'chirmoqchimisiz?"))) return;
        const data = await API.deletePayment(id);
        // 404 = yozuv allaqachon o'chirilgan: maqsad bajarilgan,
        // "Topilmadi!" xatosi ko'rsatilmaydi.
        if (data.success || data.status === 404) {
            removeLocalPayment(paymentsData, id);
            renderPaymentsNow();
            showSuccess("To'lov o'chirildi!");
            await loadData();
        } else {
            showError(data.message || 'Xatolik!');
        }
    } catch (error) {
        showError('Tarmoq xatosi!');
    } finally {
        paymentDeleteInFlight.delete(key);
    }
}

async function deleteStaffPayment(staffId, paymentId) {
    const key = 'staffPayment:' + paymentId;
    if (paymentDeleteInFlight.has(key)) return;
    paymentDeleteInFlight.add(key);
    try {
        if (!(await appConfirm("Haqiqatan ham bu to'lovni o'chirmoqchimisiz?"))) return;
        const data = await API.deleteStaffPayment(staffId, paymentId);
        if (data.success || data.status === 404) {
            removeLocalPayment(staffPaymentsData, paymentId);
            renderPaymentsNow();
            showSuccess("To'lov o'chirildi!");
            await loadData();
        } else {
            showError(data.message || 'Xatolik!');
        }
    } catch (error) {
        showError('Tarmoq xatosi!');
    } finally {
        paymentDeleteInFlight.delete(key);
    }
}

// ═══════════════════════════════════════════════════════════
// ⭐ FILTR
// ═══════════════════════════════════════════════════════════

function filterPayments() {
    const search = ''; // Card qidiruvlari alohida ishlaydi.
    const status = document.getElementById('statusFilter')?.value || 'all';
    const type = document.getElementById('paymentTypeFilter')?.value || 'all';

    let filtered = paymentsData.slice();
    if (search) {
        filtered = filtered.filter(p =>
            (p.studentName || '').toLowerCase().includes(search) ||
            (p.teacherName || '').toLowerCase().includes(search) ||
            (p.note || '').toLowerCase().includes(search)
        );
    }
    if (status !== 'all') filtered = filtered.filter(p => p.status === status);

    let filteredStaff = staffPaymentsData.slice();
    if (search) {
        filteredStaff = filteredStaff.filter(p =>
            (p.staffName || '').toLowerCase().includes(search) ||
            (p.note || '').toLowerCase().includes(search)
        );
    }
    if (status !== 'all') filteredStaff = filteredStaff.filter(p => p.status === status);

    if (type === 'student_fee') {
        filtered = filtered.filter(p => paymentTypeOf(p) === 'student_fee' || paymentTypeOf(p) === 'other_income');
        filteredStaff = [];
    } else if (type === 'teacher_salary') {
        filtered = filtered.filter(p => paymentTypeOf(p) === 'teacher_salary');
        filteredStaff = [];
    } else if (type === 'staff_salary') {
        filtered = [];
    }

    renderStaffPayments(filteredStaff);
    renderPayments(filtered);
}

// ═══════════════════════════════════════════════════════════
// ⭐ EVENT LISTENERLAR — DELEGATION BILAN
// ═══════════════════════════════════════════════════════════

function refreshPaymentSection() { filterPayments(); }

function setupPaymentSectionControls() {
    document.querySelectorAll('[data-section-search]').forEach(input => {
        input.addEventListener('focus', () => { lastPaymentSectionSearch = input.dataset.sectionSearch; });
        input.addEventListener('mouseenter', () => { lastPaymentSectionSearch = input.dataset.sectionSearch; });
        input.addEventListener('input', () => {
            const section = input.dataset.sectionSearch;
            if (paymentSectionState[section]) paymentSectionState[section].search = input.value;
            lastPaymentSectionSearch = section;
            refreshPaymentSection();
        });
    });
    document.querySelectorAll('[data-section]').forEach(select => {
        select.addEventListener('change', () => {
            const section = select.dataset.section;
            if (paymentSectionState[section]) paymentSectionState[section].pageSize = select.value;
            lastPaymentSectionSearch = section;
            refreshPaymentSection();
        });
    });
}

function setupPaymentSectionKeyboardShortcuts() {
    const shortcutSections = { '1': 'staff', '2': 'teacher', '3': 'student', '4': 'other' };
    document.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && shortcutSections[event.key]) {
            event.preventDefault();
            const section = shortcutSections[event.key];
            const input = document.querySelector(`[data-section-search="${section}"]`);
            if (input) { lastPaymentSectionSearch = section; input.focus(); input.select(); }
        }
        if (event.key === 'Escape' && document.activeElement?.matches('[data-section-search]')) document.activeElement.blur();
    });
}

function setupListeners() {
    const transactionPeriod = document.getElementById('transactionPeriod');
    if (transactionPeriod) transactionPeriod.addEventListener('change', renderTransactionCount);

    setupPaymentSectionControls();
    setupPaymentSectionKeyboardShortcuts();

    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) statusFilter.addEventListener('change', filterPayments);

    const typeFilter = document.getElementById('paymentTypeFilter');
    if (typeFilter) typeFilter.addEventListener('change', filterPayments);

    const addBtn = document.getElementById('addPaymentBtn');
    if (addBtn) addBtn.addEventListener('click', openPaymentModal);

    // ⭐ Entity selectlar, summa, oy va status listenerlari (sahifa yuklanganda darhol ulanadi)
    const studentSelect = document.getElementById('paymentStudent');
    if (studentSelect) {
        studentSelect.addEventListener('change', function() {
            const opt = this.options[this.selectedIndex];
            const teacherId = opt?.dataset?.teacher;
            const amount = Number(opt?.dataset?.amount || opt?.dataset?.monthly || 0);

            if (teacherId) {
                const teacherSelect = document.getElementById('paymentTeacher');
                if (teacherSelect) teacherSelect.value = teacherId;
            }
            if (amount > 0) {
                document.getElementById('paymentAmount').value = amount;
            }
            updateAmountCheckUI();
        });
    }

    const teacherSelect = document.getElementById('paymentTeacher');
    if (teacherSelect) {
        teacherSelect.addEventListener('change', function() {
            const type = document.getElementById('paymentType')?.value;
            if (type === 'teacher_salary') {
                const opt = this.options[this.selectedIndex];
                const amount = Number(opt?.dataset?.amount || opt?.dataset?.salary || 0);
                if (amount > 0) {
                    document.getElementById('paymentAmount').value = amount;
                }
                updateAmountCheckUI();
            }
        });
    }

    const staffSelect = document.getElementById('paymentStaff');
    if (staffSelect) {
        staffSelect.addEventListener('change', function() {
            const opt = this.options[this.selectedIndex];
            const amount = Number(opt?.dataset?.amount || opt?.dataset?.salary || 0);
            if (amount > 0) {
                document.getElementById('paymentAmount').value = amount;
            }
            updateAmountCheckUI();
        });
    }

    const amountInput = document.getElementById('paymentAmount');
    if (amountInput) {
        amountInput.addEventListener('input', updateAmountCheckUI);
    }

    const monthInput = document.getElementById('paymentMonth');
    if (monthInput) {
        monthInput.addEventListener('change', updateAmountCheckUI);
    }

    const statusSelect = document.getElementById('paymentStatus');
    if (statusSelect) {
        statusSelect.addEventListener('change', function() {
            toggleScheduledGroup(this.value);
        });
    }

    const schedDateInput = document.getElementById('paymentScheduledDate');
    const schedTimeInput = document.getElementById('paymentScheduledTime');
    if (schedDateInput) schedDateInput.addEventListener('change', updateScheduledPreview);
    if (schedTimeInput) schedTimeInput.addEventListener('change', updateScheduledPreview);

    // ⭐⭐⭐ EVENT DELEGATION — MODAL TUGMALARI UCHUN ⭐⭐⭐
    document.addEventListener('click', function(e) {
        if (e.target.id === 'modalClose' || e.target.closest('#modalClose')) {
            e.preventDefault();
            closeModal();
            return;
        }

        if (e.target.id === 'modalCancel' || e.target.closest('#modalCancel')) {
            e.preventDefault();
            closeModal();
            return;
        }

        if (e.target.id === 'paymentModal') {
            closeModal();
            return;
        }

        if (e.target.id === 'fillFullAmountBtn' || e.target.closest('#fillFullAmountBtn')) {
            e.preventDefault();
            handleFillFullAmount();
            return;
        }

        const remainingBtn = e.target.closest('.btn-apply-remaining');
        if (remainingBtn) {
            e.preventDefault();
            const rem = toSafeMoney(remainingBtn.dataset.remaining);
            const amountEl = document.getElementById('paymentAmount');
            if (amountEl && rem > 0) {
                amountEl.value = rem;
                updateAmountCheckUI();
            }
            return;
        }

        const applyDebtBtn = e.target.closest('.btn-apply-debt');
        if (applyDebtBtn) {
            e.preventDefault();
            const debtVal = toSafeMoney(applyDebtBtn.dataset.debtAmount);
            const amountEl = document.getElementById('paymentAmount');
            if (amountEl && debtVal > 0) {
                amountEl.value = debtVal;
                updateAmountCheckUI();
            }
            return;
        }

        const presetBtn = e.target.closest('.scheduled-quick-btn, .scheduled-preset-btn');
        if (presetBtn) {
            e.preventDefault();
            applyScheduledPreset(presetBtn.dataset.preset);
            return;
        }

        const typeBtn = e.target.closest('.payment-type-btn');
        if (typeBtn && !typeBtn.disabled) {
            e.preventDefault();
            const type = typeBtn.dataset.type;

            document.querySelectorAll('.payment-type-btn').forEach(b => b.classList.remove('active'));
            typeBtn.classList.add('active');

            const typeInput = document.getElementById('paymentType');
            if (typeInput) typeInput.value = type;

            updateSelectVisibility(type);
            updateAmountCheckUI();
            return;
        }

        const methodBtn = e.target.closest('.payment-method-btn');
        if (methodBtn) {
            e.preventDefault();
            const methodGrid = methodBtn.closest('.payment-method-grid');
            if (methodGrid) {
                methodGrid.querySelectorAll('.payment-method-btn').forEach(b => b.classList.remove('active'));
            }
            methodBtn.classList.add('active');

            const methodInput = document.getElementById('paymentMethod');
            if (methodInput) methodInput.value = methodBtn.dataset.method;
            return;
        }

        if (e.target.id === 'detailClose' || e.target.closest('#detailClose')) {
            e.preventDefault();
            const detailModal = document.getElementById('detailModal');
            if (detailModal) detailModal.classList.remove('active');
            return;
        }

        if (e.target.id === 'detailModal') {
            e.target.classList.remove('active');
            return;
        }
    });

    document.addEventListener('submit', function(e) {
        if (e.target.id === 'paymentForm') {
            e.preventDefault();
            handlePaymentSubmit(e);
        }
    });

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => Auth.logout());
    }
}

// ═══════════════════════════════════════════════════════════
// GLOBAL FUNKSIYALARNI OCHIQ QILISH
// ═══════════════════════════════════════════════════════════

window.editPayment = editPayment;
window.deletePayment = deletePayment;
window.editStaffPayment = editStaffPayment;
window.deleteStaffPayment = deleteStaffPayment;
window.openPaymentModal = openPaymentModal;
window.closeModal = closeModal;

console.log('✅ payments.js yuklandi (v3.0 — Qarzlar + To\'lov rejasi + To\'liq + Tekshiruv + Skeleton)');
