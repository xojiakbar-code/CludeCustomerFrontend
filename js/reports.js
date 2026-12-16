// ============================================================
// REPORTS.JS - Hisobotlar: sana filtri, sof foyda, qarzdorlar,
// to'lov usullari va guruh kesimi, eksport, kutilayotgan tushum
// Pul ta'riflari: Daromad = to'langan student_fee + other_income;
// Zarar = to'langan o'qituvchi + xodim maoshlari (b45 bilan bir xil)
// ============================================================

let revenueChartInstance = null;
let methodsChartInstance = null;
let currentData = { students: [], payments: [], groups: [], attendances: [], staffPayments: [] };
// Sana filtri holati. Default "all" — avvalgi xatti-harakat (KPI jami) saqlanadi.
let reportFilter = { preset: 'all', from: '', to: '' };
let goalDraft = { amount: '', type: 'foyda' };

function reportPaymentType(p) {
    const t = String(p?.paymentType || p?.paymenttype || p?.type || '').trim().toLowerCase();
    if (t.includes('teacher')) return 'teacher_salary';
    if (t.includes('staff')) return 'staff_salary';
    if (t.includes('other')) return 'other_income';
    if (t.includes('student')) return 'student_fee';
    if (p?.studentId || p?.studentid) return 'student_fee';
    if (p?.staffId || p?.staffid) return 'staff_salary';
    if (p?.teacherId || p?.teacherid) return 'teacher_salary';
    return 'student_fee';
}
const isPaidRow = p => String(p?.status || '').trim().toLowerCase() === 'paid';
const isIncome = p => isPaidRow(p) && (reportPaymentType(p) === 'student_fee' || reportPaymentType(p) === 'other_income');
const isZarar = p => isPaidRow(p) && (reportPaymentType(p) === 'teacher_salary' || reportPaymentType(p) === 'staff_salary');
const amountOf = p => Number(p?.amount) || 0;
const sumRows = rows => (rows || []).reduce((s, p) => s + amountOf(p), 0);
function payDate(p) {
    const d = new Date(p?.paidAt || p?.paidat || p?.createdAt || p?.createdat || '');
    return isNaN(d) ? null : d;
}
// staffpayments dagi yozuv payments da ham bo'lsa ikki marta sanalmasligi uchun
function staffZararRows(data) {
    const d = data || currentData;
    const inPayments = new Set((d.payments || []).map(p => String(p._id || p.id || '')).filter(Boolean));
    return (d.staffPayments || []).filter(p => isPaidRow(p) && !inPayments.has(String(p._id || p.id || '')));
}

// ===== Sana oralig'i =====
const DAY_MS = 86400000;
function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function endOfDay(d) { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; }
function fmtDay(d) {
    return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();
}
// preset: today | week (oxirgi 7 kun) | month (joriy oy) | all | custom
// Qaytaradi: {from,to,label,prevFrom,prevTo} — prev* oldingi teng davr (all da null)
function rangeFor(filter, now) {
    const f = filter || reportFilter;
    const n = now || new Date();
    let from, to, label;
    if (f.preset === 'today') {
        from = startOfDay(n); to = endOfDay(n); label = 'Bugun';
    } else if (f.preset === 'week') {
        from = startOfDay(new Date(n.getTime() - 6 * DAY_MS)); to = endOfDay(n); label = 'Oxirgi 7 kun';
    } else if (f.preset === 'month') {
        from = new Date(n.getFullYear(), n.getMonth(), 1); to = endOfDay(n); label = 'Joriy oy';
    } else if (f.preset === 'custom' && f.from && f.to) {
        const a = startOfDay(new Date(f.from + 'T00:00:00'));
        const b = endOfDay(new Date(f.to + 'T00:00:00'));
        from = a <= b ? a : startOfDay(new Date(f.to + 'T00:00:00'));
        to = a <= b ? b : endOfDay(new Date(f.from + 'T00:00:00'));
        label = fmtDay(from) + ' — ' + fmtDay(to);
    } else {
        return { from: null, to: null, label: 'Barchasi', prevFrom: null, prevTo: null };
    }
    let prevFrom, prevTo;
    if (f.preset === 'month') {
        prevFrom = new Date(n.getFullYear(), n.getMonth() - 1, 1);
        prevTo = endOfDay(new Date(n.getFullYear(), n.getMonth(), 0));
    } else {
        const len = to.getTime() - from.getTime() + 1;
        prevTo = new Date(from.getTime() - 1);
        prevFrom = new Date(from.getTime() - len);
    }
    return { from, to, label, prevFrom, prevTo };
}
function inRange(p, range) {
    if (!range || !range.from) return true;
    const d = payDate(p);
    if (!d) return false;
    return d >= range.from && d <= range.to;
}
function incomeRows(range, data) {
    const d = data || currentData;
    return (d.payments || []).filter(p => isIncome(p) && inRange(p, range));
}
function zararRows(range, data) {
    const d = data || currentData;
    return (d.payments || []).filter(p => isZarar(p) && inRange(p, range))
        .concat(staffZararRows(d).filter(p => inRange(p, range)));
}
function profitFor(range, data) {
    return sumRows(incomeRows(range, data)) - sumRows(zararRows(range, data));
}
// Foiz o'zgarish: oldingi davr 0 bo'lsa null (UI da "—" chiqadi)
function pctChange(current, previous) {
    if (!previous) return null;
    return Math.round(((current - previous) / Math.abs(previous)) * 100);
}

// ===== O'quvchi yordamchilari =====
const studentIdOf = s => String(s?._id || s?.id || '');
function studentPlanAmount(s) {
    const explicit = Number(s?.paymentAmount ?? s?.paymentamount) || 0;
    if (explicit > 0) return explicit;
    return Number(s?.monthlyPayment ?? s?.monthlypayment ?? s?.monthly_payment ?? s?.monthlyFee) || 0;
}
function groupOfStudent(s, groups) {
    const direct = String(s?.group || '').trim();
    const list = groups || [];
    if (direct) {
        const g = list.find(x => String(x.name || '').trim() === direct);
        return { name: direct, subject: g ? String(g.subject || '').trim() : '' };
    }
    const id = studentIdOf(s);
    const g = list.find(x => Array.isArray(x.students) && x.students.some(m =>
        String(typeof m === 'object' && m !== null ? (m._id || m.id || m.studentId || '') : m) === id));
    return g ? { name: String(g.name || 'Guruh'), subject: String(g.subject || '').trim() } : { name: '', subject: '' };
}
// Qarzdorlar: muddat o'tgan bo'lsa server yozmagan qarz ham ko'rinadi (students.js bilan bir xil)
function debtorsList(students, groups, now) {
    const n = now || new Date();
    return (students || []).map(s => {
        let debt = Number(s.unpaidDebtAmount ?? s.remaining ?? 0) || 0;
        const dueRaw = s.nextPaymentDate || s.nextpaymentdate || '';
        const due = dueRaw ? new Date(dueRaw) : null;
        const dueValid = due && !isNaN(due);
        if (!(debt > 0) && (s.status || 'active') === 'active' && studentPlanAmount(s) > 0
            && dueValid && due <= n && !(Number(s.unpaidDebtCount) > 0)) {
            debt = studentPlanAmount(s);
        }
        const daysOverdue = debt > 0 && dueValid && due < n
            ? Math.floor((startOfDay(n) - startOfDay(due)) / DAY_MS) : null;
        const grp = groupOfStudent(s, groups);
        return {
            id: studentIdOf(s), name: s.fullName || s.name || 'O\'quvchi',
            group: grp.name, subject: grp.subject,
            phone: s.phone || '', debt, daysOverdue
        };
    }).filter(d => d.debt > 0)
        .sort((a, b) => ((b.daysOverdue ?? -1) - (a.daysOverdue ?? -1)) || (b.debt - a.debt));
}

// ===== To'lov usullari kesimi =====
const METHOD_FALLBACK_NAMES = {
    cash: 'Naqd pul', click: 'Click', paynet: 'Paynet', payme: 'Payme', uzum: 'Uzum',
    uzcard: 'Uzcard', humo: 'Humo', visa: 'Visa', mastercard: 'Mastercard',
    applepay: 'Apple Pay', googlepay: 'Google Pay', other: 'Boshqa',
    card: 'Karta', bank: 'Bank o\'tkazmasi'
};
function methodName(id) {
    const list = (typeof window !== 'undefined' && window.CludePaymentMethods) || [];
    const found = list.find(m => m.id === id);
    return found ? found.name : (METHOD_FALLBACK_NAMES[id] || 'Boshqa');
}
function normalizeMethodId(p) {
    let id = String(p?.paymentMethod || p?.paymentmethod || p?.method || 'cash')
        .trim().toLowerCase().replace(/[\s_-]/g, '');
    if (id === 'naqd' || id === 'naqdpul') id = 'cash';
    if (!METHOD_FALLBACK_NAMES[id]) id = 'other';
    return id;
}
function methodBreakdown(rows) {
    const map = new Map();
    (rows || []).forEach(p => {
        const id = normalizeMethodId(p);
        map.set(id, (map.get(id) || 0) + amountOf(p));
    });
    const total = [...map.values()].reduce((s, v) => s + v, 0);
    return [...map.entries()]
        .map(([id, amount]) => ({ id, name: methodName(id), amount, pct: total ? Math.round(amount / total * 100) : 0 }))
        .filter(x => x.amount !== 0)
        .sort((a, b) => b.amount - a.amount);
}

// ===== Guruh / fan kesimi =====
function groupBreakdown(rows, students, groups) {
    const byId = new Map((students || []).map(s => [studentIdOf(s), s]));
    const map = new Map();
    (rows || []).forEach(p => {
        let name, subject = '';
        if (reportPaymentType(p) === 'other_income') {
            name = 'Boshqa daromad';
        } else {
            const s = byId.get(String(p.studentId || p.studentid || ''));
            const grp = s ? groupOfStudent(s, groups) : { name: '', subject: '' };
            name = grp.name || 'Guruhsiz';
            subject = grp.subject;
        }
        const cur = map.get(name) || { name, subject, amount: 0 };
        cur.amount += amountOf(p);
        if (!cur.subject && subject) cur.subject = subject;
        map.set(name, cur);
    });
    const total = [...map.values()].reduce((s, v) => s + v.amount, 0);
    return [...map.values()]
        .map(x => ({ ...x, pct: total ? Math.round(x.amount / total * 100) : 0 }))
        .sort((a, b) => b.amount - a.amount);
}
function subjectBreakdown(groupRows) {
    const map = new Map();
    (groupRows || []).forEach(g => {
        if (!g.subject) return;
        map.set(g.subject, (map.get(g.subject) || 0) + g.amount);
    });
    return [...map.entries()].map(([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount);
}

// ===== Kutilayotgan tushum (joriy oy) =====
function expectedIncome(students, payments, now) {
    const n = now || new Date();
    const expected = (students || [])
        .filter(s => (s.status || 'active') === 'active')
        .reduce((sum, s) => sum + studentPlanAmount(s), 0);
    const monthRange = rangeFor({ preset: 'month' }, n);
    const collected = sumRows((payments || []).filter(p =>
        isPaidRow(p) && reportPaymentType(p) === 'student_fee' && inRange(p, monthRange)));
    return {
        expected, collected,
        remaining: Math.max(expected - collected, 0),
        pct: expected > 0 ? Math.min(100, Math.round(collected / expected * 100)) : 0
    };
}


// ===== Maqsad (foyda/zarar yig'ish muddati) =====
// Sur'at: oxirgi 30 kun. Foyda = daromad - zarar (sof), Zarar = maoshlar.
function goalEstimate(goal, data, now) {
    const n = now || new Date();
    const amount = Number(goal?.amount) || 0;
    const type = goal?.type === 'zarar' ? 'zarar' : 'foyda';
    const range30 = { from: startOfDay(new Date(n.getTime() - 29 * DAY_MS)), to: endOfDay(n) };
    const income30 = sumRows(incomeRows(range30, data));
    const zarar30 = sumRows(zararRows(range30, data));
    const current = type === 'zarar' ? zarar30 : income30 - zarar30;
    const dailyRate = current / 30;
    const remaining = Math.max(amount - Math.max(current, 0), 0);
    const reached = amount > 0 && current >= amount;
    let days = null, projectedDate = null;
    if (amount > 0 && !reached && dailyRate > 0) {
        days = Math.ceil(remaining / dailyRate);
        projectedDate = new Date(startOfDay(n).getTime() + days * DAY_MS);
    }
    return {
        amount, type, income30, zarar30, current, dailyRate, remaining, reached, days,
        projectedDate,
        pct: amount > 0 ? Math.max(0, Math.min(100, Math.round(Math.max(current, 0) / amount * 100))) : 0
    };
}
function goalDurationText(days) {
    if (days == null) return '';
    if (days < 30) return days + ' kun';
    const months = Math.round(days / 30.44 * 10) / 10;
    return days + ' kun (~' + String(months).replace('.', ',') + ' oy)';
}

// ===== Grafik seriyasi (kunlik yoki oylik) =====
function chartSeries(range, income, zarar, now) {
    const n = now || new Date();
    let from = range && range.from ? new Date(range.from) : new Date(n.getFullYear(), n.getMonth() - 11, 1);
    let to = range && range.to ? new Date(range.to) : endOfDay(n);
    const days = Math.round((startOfDay(to) - startOfDay(from)) / DAY_MS) + 1;
    const monthly = days > 62;
    const labels = [], inc = [], zar = [], keys = [];
    if (monthly) {
        let cur = new Date(from.getFullYear(), from.getMonth(), 1);
        const last = new Date(to.getFullYear(), to.getMonth(), 1);
        while (cur <= last) {
            keys.push(cur.getFullYear() + '-' + cur.getMonth());
            labels.push(String(cur.getMonth() + 1).padStart(2, '0') + '.' + cur.getFullYear());
            inc.push(0); zar.push(0);
            cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
        }
    } else {
        for (let i = 0; i < days; i++) {
            const d = new Date(startOfDay(from).getTime() + i * DAY_MS);
            keys.push(d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate());
            labels.push(String(d.getDate()));
            inc.push(0); zar.push(0);
        }
    }
    const put = (arr, p) => {
        const d = payDate(p);
        if (!d) return;
        const key = monthly ? d.getFullYear() + '-' + d.getMonth()
            : d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
        const idx = keys.indexOf(key);
        if (idx >= 0) arr[idx] += amountOf(p);
    };
    (income || []).forEach(p => put(inc, p));
    (zarar || []).forEach(p => put(zar, p));
    return { labels, inc, zar, monthly, from, to };
}

// ===== CSV eksport (Excel ochadi: UTF-8 BOM + ';') =====
function csvCell(v) {
    const s = String(v == null ? '' : v);
    return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function buildCsv(summary, transactions, debtors) {
    const lines = [];
    lines.push('CludeCRM — Hisobot');
    lines.push('Davr;' + csvCell(summary.label));
    lines.push('');
    lines.push('Ko\'rsatkich;Summa (so\'m)');
    lines.push('Umumiy daromad;' + summary.revenue);
    lines.push('Zarar (maoshlar);' + summary.zarar);
    lines.push('Sof foyda;' + summary.profit);
    lines.push('Umumiy qarzdorlik;' + summary.totalDebt);
    lines.push('Kutilayotgan tushum (joriy oy);' + summary.expected);
    lines.push('Yig\'ilgan (joriy oy);' + summary.collected);
    lines.push('');
    lines.push('Tranzaksiyalar');
    lines.push('Sana;Tur;Kim / izoh;To\'lov usuli;Summa (so\'m)');
    (transactions || []).forEach(t => {
        lines.push([t.date, t.type, t.who, t.method, t.amount].map(csvCell).join(';'));
    });
    lines.push('');
    lines.push('Qarzdorlar');
    lines.push('O\'quvchi;Guruh;Telefon;Kechikkan kun;Qarz (so\'m)');
    (debtors || []).forEach(d => {
        lines.push([d.name, d.group || '', d.phone || '',
            d.daysOverdue == null ? '' : d.daysOverdue, d.debt].map(csvCell).join(';'));
    });
    return '\uFEFF' + lines.join('\r\n');
}
function transactionRows(range, data) {
    const d = data || currentData;
    const typeLabel = t => ({
        student_fee: 'O\'quvchi to\'lovi', other_income: 'Boshqa daromad',
        teacher_salary: 'O\'qituvchi maoshi', staff_salary: 'Xodim maoshi'
    }[t] || t);
    const rows = incomeRows(range, d).map(p => ({ p, sign: 1 }))
        .concat(zararRows(range, d).map(p => ({ p, sign: -1 })));
    return rows.map(({ p, sign }) => {
        const t = reportPaymentType(p);
        const date = payDate(p);
        return {
            date: date ? fmtDay(date) : '',
            type: typeLabel(t),
            who: p.studentName || p.teacherName || p.staffName || p.note || '',
            method: methodName(normalizeMethodId(p)),
            amount: sign * amountOf(p),
            _ts: date ? date.getTime() : 0
        };
    }).sort((a, b) => a._ts - b._ts).map(({ _ts, ...rest }) => rest);
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        reportPaymentType, isIncome, isZarar, rangeFor, inRange, incomeRows, zararRows,
        profitFor, pctChange, debtorsList, methodBreakdown, groupBreakdown, subjectBreakdown,
        expectedIncome, goalEstimate, goalDurationText, chartSeries, buildCsv, transactionRows, studentPlanAmount, normalizeMethodId
    };
}

// ============================================================
// UI
// ============================================================
function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const fmtMoney = v => (Number(v) || 0).toLocaleString('uz-UZ');

if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    if (!token) { window.location.href = 'index.html'; return; }

    const user = Auth.getUser();
    if (user) {
        document.getElementById('userName').textContent = user.fullName || 'Admin';
        document.getElementById('userInitial').textContent = Auth.getUserInitial();
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => { if (await appConfirm('Haqiqatan ham chiqmoqchimisiz?')) Auth.logout(); });
    }

    document.querySelectorAll('#themeToggleBtn, .theme-toggle-btn, #themeToggle').forEach(btn => {
        btn.addEventListener('click', () => { setTimeout(() => { renderRevenueChart(); renderMethodsChart(); }, 100); });
    });

    const modal = document.getElementById('detailsModal');
    if (modal) modal.addEventListener('click', function (e) { if (e.target === this) closeModal(); });

    const methodSel = document.getElementById('addMoneyMethod');
    if (methodSel && typeof window.paymentMethodOptionsHtml === 'function') {
        methodSel.innerHTML = window.paymentMethodOptionsHtml(methodSel.value || 'cash');
    }

    const addModal = document.getElementById('addMoneyModal');
    const closeAdd = () => { if (addModal) addModal.classList.remove('active'); };
    document.getElementById('addMoneyClose')?.addEventListener('click', closeAdd);
    document.getElementById('addMoneyCancel')?.addEventListener('click', closeAdd);
    if (addModal) addModal.addEventListener('click', e => { if (e.target === addModal) closeAdd(); });
    document.getElementById('addMoneyForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const amount = Number(document.getElementById('addMoneyAmount').value) || 0;
        if (!(amount > 0)) { showGlassToast('Pul sonini kiriting!'); return; }
        const btn = document.getElementById('addMoneySubmit');
        btn.disabled = true;
        try {
            const res = await API.createPayment({
                paymentType: 'other_income', amount, status: 'paid',
                paymentMethod: document.getElementById('addMoneyMethod').value,
                note: document.getElementById('addMoneyNote').value.trim(),
                month: new Date().toISOString().slice(0, 7),
                paidAt: new Date().toISOString()
            });
            if (!res || res.success === false) throw new Error((res && res.message) || 'Saqlanmadi');
            closeAdd(); e.target.reset();
            await loadAllData();
            showGlassToast("Pul qo'shildi — foydaga hisoblandi ✅");
        } catch (err) {
            showGlassToast('Xatolik: ' + (err.message || err));
        } finally { btn.disabled = false; }
    });

    const histModal = document.getElementById('calcHistoryModal');
    document.getElementById('calcHistoryClose')?.addEventListener('click', closeCalcHistory);
    if (histModal) histModal.addEventListener('click', e => { if (e.target === histModal) closeCalcHistory(); });
    document.getElementById('calcHistSelectAll')?.addEventListener('change', e => {
        document.querySelectorAll('.calc-hist-check').forEach(c => { c.checked = e.target.checked; });
        updateCalcHistButtons();
    });
    document.getElementById('calcHistDeleteSelected')?.addEventListener('click', deleteSelectedCalcHistory);
    document.getElementById('calcHistDeleteAll')?.addEventListener('click', deleteAllCalcHistory);
    window.addEventListener('clude-calc-history-changed', () => {
        updateTarixCount();
        if (histModal && histModal.classList.contains('active')) renderCalcHistoryModal();
    });

    await loadAllData();
});

// ===== Kalkulyator tarixi (calculator.js bilan bir xil localStorage) =====
function getCalcHistory() {
    if (typeof window !== 'undefined' && window.CludeCalcHistory) return window.CludeCalcHistory.list();
    try { const h = JSON.parse(localStorage.getItem('cludeCalcHistory') || '[]'); return Array.isArray(h) ? h : []; }
    catch (e) { return []; }
}
function setCalcHistory(h) {
    if (window.CludeCalcHistory) { window.CludeCalcHistory.set(h); return; }
    try { localStorage.setItem('cludeCalcHistory', JSON.stringify(h)); } catch (e) {}
    window.dispatchEvent(new CustomEvent('clude-calc-history-changed'));
}
function updateTarixCount() {
    const el = document.getElementById('calcHistoryCount');
    if (el) el.textContent = getCalcHistory().length + ' ta';
}
function openCalcHistory() {
    renderCalcHistoryModal();
    document.getElementById('calcHistoryModal')?.classList.add('active');
}
function closeCalcHistory() { document.getElementById('calcHistoryModal')?.classList.remove('active'); }
function renderCalcHistoryModal() {
    const list = document.getElementById('calcHistList');
    if (!list) return;
    const h = getCalcHistory();
    const pretty = v => esc(String(v == null ? '' : v).replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−'));
    list.innerHTML = h.length ? h.map((item, i) => {
        const d = item.at ? new Date(item.at) : null;
        const dateStr = d && !isNaN(d) ? d.toLocaleString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
        return `<label class="calc-hist-row">
            <input type="checkbox" class="calc-hist-check" data-index="${i}">
            <span class="calc-hist-date">${esc(dateStr)}</span>
            <span class="calc-hist-main">${pretty(item.expr)} = ${esc(item.result)}</span>
        </label>`;
    }).join('') : '<div class="calc-hist-empty">Tarix bo\'sh — kalkulyatorda hisob qiling, natijalar shu yerda chiqadi.</div>';
    list.querySelectorAll('.calc-hist-check').forEach(c => c.addEventListener('change', updateCalcHistButtons));
    const all = document.getElementById('calcHistSelectAll');
    if (all) { all.checked = false; all.disabled = !h.length; }
    updateCalcHistButtons();
}
function updateCalcHistButtons() {
    const h = getCalcHistory();
    const checked = document.querySelectorAll('.calc-hist-check:checked').length;
    const delSel = document.getElementById('calcHistDeleteSelected');
    const delAll = document.getElementById('calcHistDeleteAll');
    const count = document.getElementById('calcHistCount');
    if (delSel) delSel.disabled = checked === 0;
    if (delAll) delAll.disabled = h.length === 0;
    if (count) count.textContent = h.length ? (checked ? checked + ' ta belgilandi / jami ' + h.length + ' ta' : 'Jami ' + h.length + ' ta') : '';
    const all = document.getElementById('calcHistSelectAll');
    if (all && h.length) all.checked = checked === h.length;
}
function deleteSelectedCalcHistory() {
    const idx = new Set([...document.querySelectorAll('.calc-hist-check:checked')].map(c => Number(c.dataset.index)));
    if (!idx.size) return;
    setCalcHistory(getCalcHistory().filter((_, i) => !idx.has(i)));
    renderCalcHistoryModal(); updateTarixCount();
    showGlassToast('Belgilanganlar o\'chirildi');
}
async function deleteAllCalcHistory() {
    if (!getCalcHistory().length) return;
    if (typeof appConfirm === 'function' && !(await appConfirm('Kalkulyator tarixining barchasi o\'chirilsinmi?'))) return;
    setCalcHistory([]);
    renderCalcHistoryModal(); updateTarixCount();
    showGlassToast('Tarix tozalandi');
}

function openAddMoney() {
    const m = document.getElementById('addMoneyModal');
    if (m) { m.classList.add('active'); setTimeout(() => document.getElementById('addMoneyAmount')?.focus(), 50); }
}

// ===== Filtr paneli =====
function setReportFilter(preset) {
    reportFilter.preset = preset;
    if (preset === 'custom') {
        const now = new Date();
        if (!reportFilter.from) reportFilter.from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
        if (!reportFilter.to) reportFilter.to = now.toISOString().slice(0, 10);
    }
    renderDashboard();
}
function setCustomRange(which, value) {
    reportFilter[which] = value;
    reportFilter.preset = 'custom';
    if (reportFilter.from && reportFilter.to) renderDashboard();
}

// ===== Maqsad kartasi (localStorage) =====
const GOAL_KEY = 'cludeReportsGoal';
function getGoal() {
    try {
        const g = JSON.parse(localStorage.getItem(GOAL_KEY) || 'null');
        if (g && Number(g.amount) > 0) return { amount: Number(g.amount), type: g.type === 'zarar' ? 'zarar' : 'foyda' };
    } catch (e) {}
    return null;
}
function setGoalType(type) {
    goalDraft.type = type === 'zarar' ? 'zarar' : 'foyda';
    document.querySelectorAll('.goal-type-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.type === goalDraft.type));
}
function onGoalAmountInput(el) {
    const digits = String(el.value || '').replace(/\D/g, '').slice(0, 15);
    goalDraft.amount = digits;
    el.value = digits ? Number(digits).toLocaleString('uz-UZ') : '';
}
function saveGoal() {
    const amount = Number(String(goalDraft.amount || '').replace(/\D/g, '')) || 0;
    if (!(amount > 0)) { showGlassToast('Maqsad summasini kiriting!'); return; }
    try { localStorage.setItem(GOAL_KEY, JSON.stringify({ amount, type: goalDraft.type, savedAt: new Date().toISOString() })); } catch (e) {}
    renderDashboard();
    showGlassToast('Maqsad saqlandi 🎯');
}
function clearGoal() {
    try { localStorage.removeItem(GOAL_KEY); } catch (e) {}
    goalDraft = { amount: '', type: 'foyda' };
    renderDashboard();
    showGlassToast('Maqsad o\'chirildi');
}
function goalCardHtml(now) {
    const goal = getGoal();
    if (goal && !goalDraft.amount) goalDraft = { amount: String(goal.amount), type: goal.type };
    const est = goal ? goalEstimate(goal, currentData, now) : null;
    const typeName = goal && goal.type === 'zarar' ? 'Zarar' : 'Foyda';
    let result = '<p class="goal-hint">Summani yozing, Foyda yoki Zarar tanlang — hozirgi sur\'atda (oxirgi 30 kun) qancha vaqtda yig\'ilishini hisoblab beraman.</p>';
    if (est) {
        const rateText = fmtMoney(Math.round(est.dailyRate)) + ' so\'m/kun';
        let eta;
        if (est.reached) eta = '<strong style="color:#34c759;">Maqsadga yetilgan ✅</strong>';
        else if (est.days == null) eta = '<strong style="color:#ff3b30;">Hozirgi sur\'atda yig\'ilmaydi</strong> — kunlik o\'rtacha ' + typeName.toLowerCase() + ' ' + rateText + '.';
        else eta = 'Taxminan <strong>' + goalDurationText(est.days) + '</strong> ichida yig\'iladi — <strong>' + fmtDay(est.projectedDate) + '</strong> gacha.';
        result = `
            <div class="goal-progress-head">
                <span>${typeName} maqsadi: <strong>${fmtMoney(est.amount)} so'm</strong></span>
                <strong>${est.pct}%</strong>
            </div>
            <div class="goal-bar-bg"><div class="goal-bar-fill ${est.type}" style="width:${est.pct}%;"></div></div>
            <div class="goal-stats">
                <span>Oxirgi 30 kunda: <strong>${fmtMoney(est.current)} so'm</strong></span>
                <span>Qoldi: <strong>${fmtMoney(est.remaining)} so'm</strong></span>
                <span>Kunlik o'rtacha: <strong>${rateText}</strong></span>
            </div>
            <p class="goal-eta">${eta}</p>`;
    }
    return `
        <div class="chart-card goal-card no-print">
            <div class="chart-header goal-head">
                <div class="chart-title"><i class="fas fa-crosshairs" style="color:#af52de;"></i> Maqsad</div>
                ${goal ? '<button type="button" class="goal-clear" onclick="clearGoal()">O\'chirish</button>' : ''}
            </div>
            <div class="goal-form">
                <input id="goalAmount" class="goal-amount" type="text" inputmode="numeric" autocomplete="off"
                    placeholder="Summa (masalan 10 000 000)"
                    value="${goalDraft.amount ? esc(Number(goalDraft.amount).toLocaleString('uz-UZ')) : ''}"
                    oninput="onGoalAmountInput(this)" aria-label="Maqsad summasi">
                <div class="goal-types" role="group" aria-label="Maqsad turi">
                    <button type="button" class="goal-type-btn${goalDraft.type === 'foyda' ? ' active' : ''}" data-type="foyda" onclick="setGoalType('foyda')">Foyda</button>
                    <button type="button" class="goal-type-btn${goalDraft.type === 'zarar' ? ' active' : ''}" data-type="zarar" onclick="setGoalType('zarar')">Zarar</button>
                </div>
                <button type="button" class="goal-save" onclick="saveGoal()">${goal ? 'Yangilash' : 'Saqlash'}</button>
            </div>
            ${result}
        </div>`;
}

function toolbarHtml() {
    const presets = [['today', 'Bugun'], ['week', 'Hafta'], ['month', 'Oy'], ['all', 'Barchasi'], ['custom', 'Oraliq']];
    const custom = reportFilter.preset === 'custom' ? `
        <span class="filter-range">
            <input type="date" value="${esc(reportFilter.from)}" onchange="setCustomRange('from', this.value)" aria-label="Dan">
            <span>—</span>
            <input type="date" value="${esc(reportFilter.to)}" onchange="setCustomRange('to', this.value)" aria-label="Gacha">
        </span>` : '';
    return `
    <div class="reports-toolbar no-print">
        <div class="filter-presets" role="group" aria-label="Sana filtri">
            ${presets.map(([id, name]) => `<button type="button" class="preset-btn${reportFilter.preset === id ? ' active' : ''}" onclick="setReportFilter('${id}')">${name}</button>`).join('')}
            ${custom}
        </div>
        <div class="toolbar-actions">
            <button type="button" class="btn-action btn-excel" onclick="exportReportsCsv()"><i class="fas fa-file-excel"></i> Excel</button>
            <button type="button" class="btn-action btn-pdf" onclick="printReports()"><i class="fas fa-file-pdf"></i> PDF</button>
            <button type="button" class="btn-add-money" onclick="openAddMoney()"><i class="fas fa-plus"></i> Pul qo'shish</button>
        </div>
    </div>
    <p class="filter-note no-print">Sana filtri pul kartalari, grafik va kesimlarga ta'sir qiladi. Faol o'quvchilar, davomat va qarzdorlik — joriy holat.</p>`;
}

function showSkeleton() {
    const container = document.getElementById('reportsContainer');
    if (!container) return;
    const kpiSkeleton = [1,2,3,4,5,6,7].map(() => `
        <div class="kpi-card" style="pointer-events:none;">
            <div class="skeleton-box" style="width:48px; height:48px; border-radius:12px; flex-shrink:0;"></div>
            <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:4px;">
                <div class="skeleton-box" style="width:60%; height:14px;"></div>
                <div class="skeleton-box" style="width:40%; height:22px;"></div>
                <div class="skeleton-box" style="width:50%; height:12px;"></div>
            </div>
        </div>`).join('');
    const barSkeleton = [1,2,3,4].map(() => `
        <div style="display:flex; flex-direction:column; gap:6px;">
            <div style="display:flex; justify-content:space-between; gap:12px;">
                <div class="skeleton-box" style="width:55%; height:14px;"></div>
                <div class="skeleton-box" style="width:44px; height:14px;"></div>
            </div>
            <div class="skeleton-box" style="width:100%; height:8px; border-radius:4px;"></div>
        </div>`).join('');
    container.innerHTML = `
        ${toolbarHtml()}
        <div class="kpi-grid">${kpiSkeleton}</div>
        <div class="chart-card" style="height:150px;">
            <div class="skeleton-box" style="width:30%; height:20px;"></div>
            <div class="skeleton-box" style="width:100%; height:42px; margin-top:16px; border-radius:10px;"></div>
            <div class="skeleton-box" style="width:70%; height:14px; margin-top:14px;"></div>
        </div>
        <div class="chart-card" style="height:150px;">
            <div class="skeleton-box" style="width:40%; height:20px;"></div>
            <div class="skeleton-box" style="width:100%; height:12px; margin-top:18px; border-radius:6px;"></div>
            <div class="skeleton-box" style="width:60%; height:14px; margin-top:14px;"></div>
        </div>
        <div class="charts-grid">
            <div class="chart-card" style="height:341px;">
                <div class="chart-header"><div class="skeleton-box" style="flex:1; min-width:0; max-width:280px; height:20px;"></div></div>
                <div class="skeleton-box" style="flex:1; min-height:250px; border-radius:12px;"></div>
            </div>
            <div class="chart-card" style="height:341px;">
                <div class="chart-header"><div class="skeleton-box" style="width:60%; height:20px;"></div></div>
                <div style="display:flex; flex-direction:column; gap:16px; max-height:250px; overflow:hidden;">${barSkeleton}</div>
            </div>
        </div>
        <div class="breakdown-grid">
            <div class="chart-card" style="height:341px;">
                <div class="chart-header"><div class="skeleton-box" style="width:60%; height:20px;"></div></div>
                <div style="display:flex; flex-direction:column; gap:16px; overflow:hidden;">${barSkeleton}</div>
            </div>
            <div class="chart-card" style="height:341px;">
                <div class="chart-header"><div class="skeleton-box" style="width:60%; height:20px;"></div></div>
                <div style="display:flex; flex-direction:column; gap:16px; overflow:hidden;">${barSkeleton}</div>
            </div>
        </div>
        <div class="table-card">
            <div class="table-header"><div class="skeleton-box" style="flex:1; min-width:0; max-width:260px; height:20px;"></div></div>
            <div class="table-responsive"><table><tbody>
                ${[1,2,3,4,5].map(() => `<tr>
                    <td><div class="skeleton-box" style="width:65%; height:14px;"></div></td>
                    <td><div class="skeleton-box" style="width:55%; height:14px;"></div></td>
                    <td><div class="skeleton-box" style="width:45%; height:14px;"></div></td>
                </tr>`).join('')}
            </tbody></table></div>
        </div>`;
}

async function loadAllData() {
    showSkeleton();
    try {
        const [studentsRes, paymentsRes, groupsRes, attendancesRes, staffPaymentsRes] = await Promise.all([
            API.getStudents(),
            API.getPayments(),
            API.getGroups(),
            API.getAttendances(),
            (typeof API.getAllStaffPayments === 'function' ? API.getAllStaffPayments().catch(() => ({ data: [] })) : Promise.resolve({ data: [] }))
        ]);
        currentData.students = studentsRes.data || [];
        currentData.payments = paymentsRes.data || [];
        currentData.groups = groupsRes.data || [];
        currentData.attendances = attendancesRes.data || [];
        currentData.staffPayments = staffPaymentsRes.data || [];
        renderDashboard();
        setTimeout(() => showGlassToast('Ma\'lumotlar yuklandi'), 300);
    } catch (error) {
        console.error('Xatolik:', error);
        document.getElementById('reportsContainer').innerHTML = '<p style="color:red; text-align:center; padding:50px;">Xatolik yuz berdi</p>';
    }
}

function breakdownBars(rows, emptyText) {
    if (!rows.length) return `<p class="breakdown-empty">${esc(emptyText)}</p>`;
    const max = Math.max(...rows.map(r => r.amount), 1);
    return rows.map(r => `
        <div class="occupancy-item">
            <div class="occupancy-header">
                <span class="breakdown-name" title="${esc(r.name)}">${esc(r.name)}${r.subject ? ` <span class="breakdown-subject">• ${esc(r.subject)}</span>` : ''}</span>
                <span class="breakdown-amount">${fmtMoney(r.amount)} so'm${r.pct != null ? ` <span class="breakdown-pct">(${r.pct}%)</span>` : ''}</span>
            </div>
            <div class="occupancy-bar-bg"><div class="occupancy-bar-fill" style="width:${Math.max(2, Math.round(r.amount / max * 100))}%;"></div></div>
        </div>`).join('');
}

function renderDashboard() {
    const container = document.getElementById('reportsContainer');
    if (!container) return;
    const now = new Date();
    const range = rangeFor(reportFilter, now);
    const income = incomeRows(range);
    const zarar = zararRows(range);
    const totalRevenue = sumRows(income);
    const totalZarar = sumRows(zarar);
    const profit = totalRevenue - totalZarar;
    let profitSub;
    if (range.prevFrom) {
        const prevProfit = profitFor({ from: range.prevFrom, to: range.prevTo });
        const pct = pctChange(profit, prevProfit);
        profitSub = pct === null
            ? 'oldingi davrga nisbatan: —'
            : `oldingi davrga nisbatan: ${pct > 0 ? '▲ +' : pct < 0 ? '▼ ' : ''}${pct}%`;
    } else {
        profitSub = 'barcha davr uchun';
    }

    const activeStudentsCount = currentData.students.filter(s => (s.status || 'active') === 'active').length;
    const debtors = debtorsList(currentData.students, currentData.groups, now);
    const totalDebt = debtors.reduce((s, d) => s + d.debt, 0);
    const expected = expectedIncome(currentData.students, currentData.payments, now);
    const methods = methodBreakdown(income);
    const groupRows = groupBreakdown(income, currentData.students, currentData.groups);
    const subjectRows = subjectBreakdown(groupRows);

    let attendancePercent = 0;
    if (currentData.attendances.length > 0) {
        const currentMonthAtt = currentData.attendances.filter(a => {
            if (!a.date) return false;
            const d = new Date(a.date);
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        });
        const pool = currentMonthAtt.length > 0 ? currentMonthAtt : currentData.attendances;
        const studentAtt = pool.filter(a => !a.type || a.type === 'student');
        const targetAtt = studentAtt.length > 0 ? studentAtt : pool;
        const presentCount = targetAtt.filter(a => a.attendance === 'present' || a.status === 'present' || a.status === 'keldi').length;
        attendancePercent = targetAtt.length ? Math.round((presentCount / targetAtt.length) * 100) : 0;
    }

    container.innerHTML = `
        ${toolbarHtml()}
        <div class="kpi-grid">
            <div class="kpi-card" onclick="showDetails('revenue')">
                <div class="kpi-icon" style="color:#34c759;"><i class="fas fa-wallet"></i></div>
                <div class="kpi-info"><span class="kpi-title">Umumiy Daromad</span><span class="kpi-value">${fmtMoney(totalRevenue)}</span><span class="kpi-sub">${esc(range.label)}</span></div>
            </div>
            <div class="kpi-card" onclick="showDetails('zarar')">
                <div class="kpi-icon" style="color:#ff9500;"><i class="fas fa-arrow-trend-down"></i></div>
                <div class="kpi-info"><span class="kpi-title">Zarar</span><span class="kpi-value" style="color:#ff9500;">${fmtMoney(totalZarar)}</span><span class="kpi-sub">${esc(range.label)}</span></div>
            </div>
            <div class="kpi-card" onclick="showDetails('profit')">
                <div class="kpi-icon" style="color:${profit >= 0 ? '#34c759' : '#ff3b30'};"><i class="fas fa-scale-balanced"></i></div>
                <div class="kpi-info"><span class="kpi-title">Sof Foyda</span><span class="kpi-value" style="color:${profit >= 0 ? '#34c759' : '#ff3b30'};">${fmtMoney(profit)}</span><span class="kpi-sub">${esc(profitSub)}</span></div>
            </div>
            <div class="kpi-card" onclick="showDetails('students')">
                <div class="kpi-icon" style="color:#007aff;"><i class="fas fa-users"></i></div>
                <div class="kpi-info"><span class="kpi-title">Faol O'quvchilar</span><span class="kpi-value">${activeStudentsCount}</span><span class="kpi-sub">joriy holat</span></div>
            </div>
            <div class="kpi-card" onclick="showDetails('attendance')">
                <div class="kpi-icon" style="color:#ff9500;"><i class="fas fa-calendar-check"></i></div>
                <div class="kpi-info"><span class="kpi-title">O'rtacha Davomat</span><span class="kpi-value">${attendancePercent}%</span><span class="kpi-sub">joriy oy</span></div>
            </div>
            <div class="kpi-card" onclick="showDetails('debt')">
                <div class="kpi-icon" style="color:#ff3b30;"><i class="fas fa-exclamation-circle"></i></div>
                <div class="kpi-info"><span class="kpi-title">Umumiy Qarzdorlik</span><span class="kpi-value" style="color:${totalDebt > 0 ? '#ff3b30' : 'inherit'}">${fmtMoney(totalDebt)}</span><span class="kpi-sub">joriy holat</span></div>
            </div>
            <div class="kpi-card" onclick="openCalcHistory()" title="Kalkulyator tarixini ochish">
                <div class="kpi-icon" style="color:#af52de;"><i class="fas fa-history"></i></div>
                <div class="kpi-info"><span class="kpi-title">Tarix</span><span class="kpi-value" id="calcHistoryCount">${getCalcHistory().length} ta</span><span class="kpi-sub">kalkulyator</span></div>
            </div>
        </div>

        ${goalCardHtml(now)}

        <div class="chart-card expected-card">
            <div class="expected-head">
                <div class="chart-title"><i class="fas fa-bullseye" style="color:#007aff;"></i> Kutilayotgan tushum</div>
                <span class="expected-pct">${expected.pct}% yig'ildi</span>
            </div>
            <div class="expected-bar-bg"><div class="expected-bar-fill" style="width:${expected.pct}%;"></div></div>
            <div class="expected-stats">
                <div class="expected-stat">
                    <span class="expected-stat-label">Kutilayotgan</span>
                    <strong class="expected-stat-value">${fmtMoney(expected.expected)} so'm</strong>
                </div>
                <div class="expected-stat">
                    <span class="expected-stat-label">Yig'ilgan</span>
                    <strong class="expected-stat-value" style="color:#34c759;">${fmtMoney(expected.collected)} so'm</strong>
                </div>
                <div class="expected-stat">
                    <span class="expected-stat-label">Qolgan</span>
                    <strong class="expected-stat-value" style="color:#ff9500;">${fmtMoney(expected.remaining)} so'm</strong>
                </div>
            </div>
            <p class="expected-note">Faol o'quvchilarning oylik to'lovlari yig'indisi; yig'ilgan — joriy oyda to'langan o'quvchi to'lovlari (Boshqa daromad kirmaydi).</p>
        </div>

        <div class="charts-grid">
            <div class="chart-card">
                <div class="chart-header">
                    <div class="chart-title"><i class="fas fa-chart-line"></i> Daromad Dinamikasi <span class="chart-period">(${esc(range.label)})</span></div>
                </div>
                <div class="chart-body"><canvas id="revenueChart"></canvas></div>
            </div>
            <div class="chart-card occupancy-card">
                <div class="chart-header"><div class="chart-title"><i class="fas fa-users-cog"></i> Guruhlar To'lishi</div></div>
                <div class="chart-body"><div class="occupancy-list">${renderOccupancy()}</div></div>
            </div>
        </div>

        <div class="breakdown-grid">
            <div class="chart-card breakdown-card">
                <div class="chart-header"><div class="chart-title"><i class="fas fa-credit-card"></i> To'lov Usullari Kesimi</div></div>
                <div class="methods-wrap">
                    <div class="methods-chart"><canvas id="methodsChart"></canvas></div>
                    <div class="breakdown-list">${breakdownBars(methods, 'Bu davrda daromad yo\'q')}</div>
                </div>
            </div>
            <div class="chart-card breakdown-card">
                <div class="chart-header"><div class="chart-title"><i class="fas fa-layer-group"></i> Guruh / Fan Bo'yicha Daromad</div></div>
                <div class="breakdown-list">${breakdownBars(groupRows, 'Bu davrda daromad yo\'q')}</div>
                ${subjectRows.length ? `<div class="subject-block">
                    <div class="subject-title">Fanlar bo'yicha</div>
                    ${breakdownBars(subjectRows, '')}
                </div>` : ''}
            </div>
        </div>

        <div class="table-card">
            <div class="table-header">
                <div class="table-title"><i class="fas fa-file-invoice-dollar"></i> Qarzdorlar Ro'yxati (${debtors.length} ta)</div>
                <button class="btn-action btn-excel no-print" onclick="exportReportsCsv()"><i class="fas fa-file-excel"></i> Excelga yuklash</button>
            </div>
            <div class="table-responsive debtors-scroll">
                <table>
                    <thead><tr><th>O'quvchi</th><th>Guruh</th><th>Telefon</th><th>Kechikkan kun</th><th>Qarz Miqdori</th></tr></thead>
                    <tbody>
                        ${debtors.length === 0 ? '<tr><td colspan="5" style="text-align:center; padding:20px;">Qarzdorlar yo\'q ✅</td></tr>' :
                        debtors.map(d => `
                            <tr>
                                <td>${d.id ? `<a class="debtor-link" href="student-profile.html?id=${encodeURIComponent(d.id)}"><strong>${esc(d.name)}</strong></a>` : `<strong>${esc(d.name)}</strong>`}</td>
                                <td>${esc(d.group || '—')}</td>
                                <td>${d.phone ? `<a class="debtor-phone" href="tel:${esc(String(d.phone).replace(/[^+\d]/g, ''))}"><i class="fas fa-phone"></i> ${esc(d.phone)}</a>` : '—'}</td>
                                <td>${d.daysOverdue == null ? '—' : `<span class="overdue-badge">${d.daysOverdue} kun</span>`}</td>
                                <td style="color:#ff3b30; font-weight:700; white-space:nowrap;">${fmtMoney(d.debt)} so'm</td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>
        </div>`;

    renderRevenueChart();
    renderMethodsChart();
}

function renderOccupancy() {
    if (currentData.groups.length === 0) return '<p style="color:var(--text-muted);font-size:0.85rem; text-align:center; padding:20px;">Guruhlar yo\'q</p>';
    return currentData.groups.map(g => {
        const count = g.studentCount || (Array.isArray(g.students) ? g.students.length : 0);
        const max = 15;
        let percent = Math.round((count / max) * 100);
        if (percent > 100) percent = 100;
        return `
            <div class="occupancy-item">
                <div class="occupancy-header"><span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:70%;">${esc(g.name)}</span> <span>${count} / ${max}</span></div>
                <div class="occupancy-bar-bg"><div class="occupancy-bar-fill" style="width:${percent}%;"></div></div>
            </div>`;
    }).join('');
}

function chartColors() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
        isDark,
        text: isDark ? '#aeaeb2' : '#48484a',
        grid: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'
    };
}

function renderRevenueChart() {
    const canvas = document.getElementById('revenueChart');
    if (!canvas || typeof Chart === 'undefined') return;
    const { isDark, text, grid } = chartColors();
    if (revenueChartInstance) revenueChartInstance.destroy();
    const range = rangeFor(reportFilter);
    const series = chartSeries(range, incomeRows(range), zararRows(range));
    revenueChartInstance = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
            labels: series.labels,
            datasets: [{
                label: 'Daromad', data: series.inc,
                borderColor: '#34c759', backgroundColor: '#ffffff', pointBorderColor: '#34c759',
                pointBorderWidth: 2, pointRadius: 3, pointHoverRadius: 5, borderWidth: 2, fill: false, tension: 0
            }, {
                label: 'Zarar', data: series.zar,
                borderColor: '#ff3b30', backgroundColor: '#ffffff', pointBorderColor: '#ff3b30',
                pointBorderWidth: 2, pointRadius: 3, pointHoverRadius: 5, borderWidth: 2, fill: false, tension: 0
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { display: true, labels: { color: text, boxWidth: 12 } },
                tooltip: {
                    backgroundColor: isDark ? 'rgba(30,30,35,0.9)' : 'rgba(255,255,255,0.9)',
                    titleColor: isDark ? '#fff' : '#000', bodyColor: isDark ? '#fff' : '#000',
                    callbacks: {
                        title: ctx => series.monthly ? ctx[0].label : ctx[0].label + '-kun',
                        label: ctx => ctx.dataset.label + ': ' + ctx.parsed.y.toLocaleString('uz-UZ') + ' so\'m'
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true, grid: { color: grid, drawBorder: false },
                    ticks: {
                        color: text,
                        callback: v => v >= 1000000 ? (v / 1000000) + ' mln' : v >= 1000 ? (v / 1000) + ' ming' : v
                    }
                },
                x: {
                    grid: { display: true, color: grid, drawBorder: false },
                    ticks: {
                        // Har bir kun/oy ko'rinadi: 30, 1, 2, 3 ... (autoSkip o'chiq)
                        color: text, autoSkip: false,
                        maxRotation: series.labels.length > 14 ? 45 : 0,
                        minRotation: series.labels.length > 14 ? 45 : 0,
                        font: { size: (canvas.clientWidth && canvas.clientWidth < 560) ? 9 : 11 }
                    }
                }
            }
        }
    });
}

const METHOD_COLORS = ['#34c759', '#007aff', '#ff9500', '#af52de', '#ff3b30', '#5ac8fa',
    '#ffcc00', '#ff6482', '#64d2ff', '#30d158', '#bf5af2', '#8e8e93'];
function renderMethodsChart() {
    const canvas = document.getElementById('methodsChart');
    if (!canvas || typeof Chart === 'undefined') return;
    const { isDark, text } = chartColors();
    if (methodsChartInstance) methodsChartInstance.destroy();
    const methods = methodBreakdown(incomeRows(rangeFor(reportFilter)));
    methodsChartInstance = new Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: methods.map(m => m.name),
            datasets: [{
                data: methods.map(m => m.amount),
                backgroundColor: methods.map((_, i) => METHOD_COLORS[i % METHOD_COLORS.length]),
                borderColor: isDark ? '#1c1c1e' : '#ffffff', borderWidth: 2
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false, cutout: '62%',
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: isDark ? 'rgba(30,30,35,0.9)' : 'rgba(255,255,255,0.9)',
                    titleColor: isDark ? '#fff' : '#000', bodyColor: isDark ? '#fff' : '#000',
                    callbacks: {
                        label: ctx => {
                            const m = methods[ctx.dataIndex];
                            return ' ' + fmtMoney(m.amount) + ' so\'m (' + m.pct + '%)';
                        }
                    }
                }
            }
        }
    });
    canvas.style.display = methods.length ? '' : 'none';
    void text;
}

// ===== Eksport =====
function exportReportsCsv() {
    const now = new Date();
    const range = rangeFor(reportFilter, now);
    const revenue = sumRows(incomeRows(range));
    const zarar = sumRows(zararRows(range));
    const debtors = debtorsList(currentData.students, currentData.groups, now);
    const expected = expectedIncome(currentData.students, currentData.payments, now);
    const csv = buildCsv({
        label: range.label, revenue, zarar, profit: revenue - zarar,
        totalDebt: debtors.reduce((s, d) => s + d.debt, 0),
        expected: expected.expected, collected: expected.collected
    }, transactionRows(range), debtors);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hisobot-' + now.toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showGlassToast('Excel (CSV) fayl yuklandi ✅');
}
function printReports() {
    const prevTitle = document.title;
    document.title = 'CludeCRM — Hisobot (' + rangeFor(reportFilter).label + ')';
    window.print();
    setTimeout(() => { document.title = prevTitle; }, 500);
}

function showDetails(type) {
    const modal = document.getElementById('detailsModal');
    const title = document.getElementById('modalTitle');
    const body = document.getElementById('modalBody');
    if (!modal || !title || !body) return;
    const range = rangeFor(reportFilter);

    if (type === 'revenue' || type === 'profit') {
        const revenue = sumRows(incomeRows(range));
        const zarar = sumRows(zararRows(range));
        title.innerHTML = type === 'profit'
            ? '<i class="fas fa-scale-balanced" style="color:#34c759;"></i> Sof Foyda Tafsilotlari'
            : '<i class="fas fa-wallet" style="color:#34c759;"></i> Daromad Tafsilotlari';
        let html = `<div class="modal-list-item"><span>Daromad (${esc(range.label)})</span> <strong>+${fmtMoney(revenue)} so'm</strong></div>
            <div class="modal-list-item"><span>Zarar (maoshlar)</span> <strong style="color:#ff9500;">-${fmtMoney(zarar)} so'm</strong></div>
            <div class="modal-list-item"><span><strong>Sof foyda</strong></span> <strong style="color:${revenue - zarar >= 0 ? '#34c759' : '#ff3b30'};">${fmtMoney(revenue - zarar)} so'm</strong></div>
            <h4 style="margin:14px 0 12px;font-size:0.9rem;">Oxirgi 5 ta tushum:</h4>`;
        const recent = incomeRows(range).sort((a, b) => (payDate(b) || 0) - (payDate(a) || 0)).slice(0, 5);
        if (!recent.length) html += '<p style="text-align:center; color:var(--text-muted);">To\'lovlar yo\'q</p>';
        recent.forEach(p => {
            html += `<div class="modal-list-item"><span>${esc(reportPaymentType(p) === 'other_income' ? ('Boshqa' + (p.note ? ': ' + p.note : '')) : (p.studentName || 'O\'quvchi'))}</span> <strong>+${fmtMoney(p.amount)} so'm</strong></div>`;
        });
        body.innerHTML = html;
    }
    else if (type === 'zarar') {
        title.innerHTML = '<i class="fas fa-arrow-trend-down" style="color:#ff9500;"></i> Zarar Tafsilotlari';
        const rows = zararRows(range)
            .map(p => ({ name: p.teacherName || p.staffName || 'Maosh', amount: p.amount, at: payDate(p) }))
            .sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 5);
        let html = `<h4 style="margin-bottom:12px;font-size:0.9rem;">Oxirgi chiqimlar (${esc(range.label)}):</h4>`;
        if (!rows.length) html += '<p style="text-align:center; color:var(--text-muted);">Chiqimlar yo\'q</p>';
        rows.forEach(p => { html += `<div class="modal-list-item"><span>${esc(p.name)}</span> <strong style="color:#ff9500;">-${fmtMoney(p.amount)} so'm</strong></div>`; });
        body.innerHTML = html;
    }
    else if (type === 'students') {
        title.innerHTML = '<i class="fas fa-users" style="color:#007aff;"></i> Faol O\'quvchilar';
        let html = '<h4 style="margin-bottom:12px;font-size:0.9rem;">Oxirgi qo\'shilganlar:</h4>';
        const recent = currentData.students.filter(s => (s.status || 'active') === 'active')
            .sort((a, b) => new Date(b.createdAt || b.createdat || 0) - new Date(a.createdAt || a.createdat || 0)).slice(0, 5);
        if (!recent.length) html += '<p style="text-align:center; color:var(--text-muted);">O\'quvchilar yo\'q</p>';
        recent.forEach(s => {
            const created = s.createdAt || s.createdat;
            const dateStr = created && typeof formatUzDateNumeric === 'function' ? formatUzDateNumeric(created) : '-';
            html += `<div class="modal-list-item"><span>${esc(s.fullName)}</span> <span style="color:var(--text-muted); font-size:0.8rem;">${esc(dateStr)}</span></div>`;
        });
        body.innerHTML = html;
    }
    else if (type === 'debt') {
        title.innerHTML = '<i class="fas fa-exclamation-circle" style="color:#ff3b30;"></i> Eng Katta Qarzdorlar';
        const debtors = debtorsList(currentData.students, currentData.groups).slice(0, 5);
        let html = debtors.length ? '' : '<p style="text-align:center;color:var(--color-success); padding:20px;">Barcha to\'lovlar qilingan! ✅</p>';
        debtors.forEach(d => {
            html += `<div class="modal-list-item"><span>${esc(d.name)}${d.daysOverdue != null ? ` <span style="color:var(--text-muted);font-size:.8rem;">(${d.daysOverdue} kun)</span>` : ''}</span> <strong style="color:#ff3b30;">${fmtMoney(d.debt)} so'm</strong></div>`;
        });
        body.innerHTML = html;
    }
    else if (type === 'attendance') {
        title.innerHTML = '<i class="fas fa-calendar-check" style="color:#ff9500;"></i> Davomat Tafsilotlari';
        const now = new Date();
        const currentMonthAtt = currentData.attendances.filter(a => {
            if (!a.date) return false;
            const d = new Date(a.date);
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        });
        const present = currentMonthAtt.filter(a => a.attendance === 'present' || a.status === 'present' || a.status === 'keldi').length;
        const absent = currentMonthAtt.filter(a => a.attendance === 'absent' || a.status === 'kelmadi').length;
        const reason = currentMonthAtt.filter(a => a.attendance === 'absent_reason' || a.status === 'sababli').length;
        body.innerHTML = `
            <h4 style="margin-bottom:16px; text-align:center;">Shu oy uchun ma'lumotlar</h4>
            <div class="modal-list-item"><span>✅ Keldi</span> <strong>${present} ta</strong></div>
            <div class="modal-list-item"><span>❌ Kelmadi</span> <strong>${absent} ta</strong></div>
            <div class="modal-list-item"><span>⚠️ Sababli</span> <strong>${reason} ta</strong></div>
            <div class="modal-list-item" style="border-top:2px solid var(--border-color); margin-top:8px; padding-top:12px;">
                <span><strong>Jami belgilangan:</strong></span> <strong>${currentMonthAtt.length} ta</strong>
            </div>`;
    }
    modal.classList.add('active');
}

function closeModal() { document.getElementById('detailsModal').classList.remove('active'); }

function showGlassToast(message) {
    const existing = document.querySelector('.glass-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'glass-toast';
    toast.innerHTML = `<i class="fas fa-check-circle" style="color:#34c759; font-size:1.2rem;"></i> <span>${esc(message)}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 50);
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 400); }, 3000);
}

if (typeof console !== 'undefined') console.log('✅ reports.js yuklandi');
