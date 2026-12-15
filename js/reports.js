// ============================================================
// REPORTS.JS - KUNLIK DAROMAD VA TAQVIM BILAN
// ============================================================

let revenueChartInstance = null;
let currentData = { students: [], payments: [], groups: [], attendances: [], staffPayments: [] };
// To'lov turi maydon nomlari har xil bo'lishi mumkin (paymentType/paymenttype/type)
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
// Zarar = to'langan o'qituvchi + xodim maoshlari (Payments "Jami xarajatlar" bilan bir xil)
const isZarar = p => isPaidRow(p) && (reportPaymentType(p) === 'teacher_salary' || reportPaymentType(p) === 'staff_salary');
// staffpayments dagi yozuv payments da ham bo'lsa ikki marta sanalmasligi uchun
function staffZararRows() {
    const inPayments = new Set((currentData.payments || []).map(p => String(p._id || p.id || '')).filter(Boolean));
    return (currentData.staffPayments || []).filter(p => isPaidRow(p) && !inPayments.has(String(p._id || p.id || '')));
}

document.addEventListener('DOMContentLoaded', async () => {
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
        btn.addEventListener('click', () => { setTimeout(renderRevenueChart, 100); });
    });

    const modal = document.getElementById('detailsModal');
    if (modal) {
        modal.addEventListener('click', function(e) { if (e.target === this) closeModal(); });
    }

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
    if (window.CludeCalcHistory) return window.CludeCalcHistory.list();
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
function escapeCalcHtml(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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
    const pretty = v => escapeCalcHtml(String(v == null ? '' : v).replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−'));
    list.innerHTML = h.length ? h.map((item, i) => {
        const d = item.at ? new Date(item.at) : null;
        const dateStr = d && !isNaN(d) ? d.toLocaleString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
        return `<label class="calc-hist-row">
            <input type="checkbox" class="calc-hist-check" data-index="${i}">
            <span class="calc-hist-date">${escapeCalcHtml(dateStr)}</span>
            <span class="calc-hist-main">${pretty(item.expr)} = ${escapeCalcHtml(item.result)}</span>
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

function showSkeleton() {
    const container = document.getElementById('reportsContainer');
    if (!container) return;

    // Real tuzilma: 4 KPI + grafiklar (header+250 body) + qarzdorlar jadvali.
    // Karta balandligi: padding 40 + header 31 + margin 20 + body 250 = 341.
    const occupancyItems = [1,2,3,4,5].map(() => `
        <div style="display:flex; flex-direction:column; gap:6px;">
            <div style="display:flex; justify-content:space-between; gap:12px;">
                <div class="skeleton-box" style="width:55%; height:14px;"></div>
                <div class="skeleton-box" style="width:44px; height:14px;"></div>
            </div>
            <div class="skeleton-box" style="width:100%; height:8px; border-radius:4px;"></div>
        </div>
    `).join('');
    const tableRows = [1,2,3,4,5].map(() => `
        <tr>
            <td><div class="skeleton-box" style="width:65%; height:14px;"></div></td>
            <td><div class="skeleton-box" style="width:55%; height:14px;"></div></td>
            <td><div class="skeleton-box" style="width:45%; height:14px;"></div></td>
        </tr>
    `).join('');

    container.innerHTML = `
        <div style="display:flex;justify-content:flex-end;">
            <button type="button" class="btn-add-money" onclick="openAddMoney()"><i class="fas fa-plus"></i> Pul qo'shish</button>
        </div>
        <div class="kpi-grid">
            ${[1,2,3,4,5,6].map(() => `
                <div class="kpi-card" style="pointer-events:none;">
                    <div class="skeleton-box" style="width:48px; height:48px; border-radius:12px; flex-shrink:0;"></div>
                    <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:4px;">
                        <div class="skeleton-box" style="width:60%; height:14px;"></div>
                        <div class="skeleton-box" style="width:40%; height:22px;"></div>
                    </div>
                </div>
            `).join('')}
        </div>
        <div class="charts-grid">
            <div class="chart-card" style="height:341px;">
                <div class="chart-header">
                    <div class="skeleton-box" style="flex:1; min-width:0; max-width:280px; height:20px;"></div>
                    <div class="skeleton-box" style="width:150px; max-width:42%; height:31px; border-radius:8px; flex-shrink:0; margin-left:12px;"></div>
                </div>
                <div class="skeleton-box" style="flex:1; min-height:250px; border-radius:12px;"></div>
            </div>
            <div class="chart-card" style="height:341px;">
                <div class="chart-header">
                    <div class="skeleton-box" style="width:60%; height:20px;"></div>
                </div>
                <div style="display:flex; flex-direction:column; gap:16px; max-height:250px; overflow:hidden;">
                    ${occupancyItems}
                </div>
            </div>
        </div>
        <div class="table-card">
            <div class="table-header">
                <div class="skeleton-box" style="flex:1; min-width:0; max-width:260px; height:20px;"></div>
                <div class="skeleton-box" style="width:150px; max-width:42%; height:33px; border-radius:8px; flex-shrink:0; margin-left:12px;"></div>
            </div>
            <div class="table-responsive">
                <table>
                    <thead><tr>
                        <th><div class="skeleton-box" style="width:60%; height:12px;"></div></th>
                        <th><div class="skeleton-box" style="width:50%; height:12px;"></div></th>
                        <th><div class="skeleton-box" style="width:55%; height:12px;"></div></th>
                    </tr></thead>
                    <tbody>${tableRows}</tbody>
                </table>
            </div>
        </div>
    `;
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

function renderDashboard() {
    const totalRevenue = currentData.payments.filter(isIncome)
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    // Zarar: o'qituvchiga berilgan maoshlar + xodim maoshlari (chiqim)
    const totalZarar = currentData.payments.filter(isZarar).reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
        + staffZararRows().reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const activeStudentsCount = currentData.students.filter(s => s.status === 'active').length;
    const debtOf = s => Number(s.unpaidDebtAmount ?? s.remaining ?? 0) || 0;
    const totalDebt = currentData.students.reduce((sum, s) => sum + debtOf(s), 0);
    const debtors = currentData.students.filter(s => debtOf(s) > 0).sort((a,b) => debtOf(b) - debtOf(a));

    let attendancePercent = 0;
    if (currentData.attendances.length > 0) {
        const now = new Date();
        const currentMonthAtt = currentData.attendances.filter(a => {
            if(!a.date) return false;
            const d = new Date(a.date);
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        });
        const _pool = currentMonthAtt.length > 0 ? currentMonthAtt : currentData.attendances;
        const _studentAtt = _pool.filter(a => !a.type || a.type === 'student');
        const targetAtt = _studentAtt.length > 0 ? _studentAtt : _pool;
        const presentCount = targetAtt.filter(a => a.attendance === 'present').length;
        attendancePercent = Math.round((presentCount / targetAtt.length) * 100);
    }

    const container = document.getElementById('reportsContainer');
    if (!container) return;

    const now = new Date();
    const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    container.innerHTML = `
        <div style="display:flex;justify-content:flex-end;">
            <button type="button" class="btn-add-money" onclick="openAddMoney()"><i class="fas fa-plus"></i> Pul qo'shish</button>
        </div>
        <div class="kpi-grid">
            <div class="kpi-card" onclick="showDetails('revenue')">
                <div class="kpi-icon" style="color: #34c759;"><i class="fas fa-wallet"></i></div>
                <div class="kpi-info"><span class="kpi-title">Umumiy Daromad</span><span class="kpi-value">${totalRevenue.toLocaleString('uz-UZ')}</span></div>
            </div>
            <div class="kpi-card" onclick="showDetails('zarar')">
                <div class="kpi-icon" style="color: #ff9500;"><i class="fas fa-arrow-trend-down"></i></div>
                <div class="kpi-info"><span class="kpi-title">Zarar</span><span class="kpi-value" style="color:#ff9500;">${totalZarar.toLocaleString('uz-UZ')}</span></div>
            </div>
            <div class="kpi-card" onclick="showDetails('students')">
                <div class="kpi-icon" style="color: #007aff;"><i class="fas fa-users"></i></div>
                <div class="kpi-info"><span class="kpi-title">Faol O'quvchilar</span><span class="kpi-value">${activeStudentsCount}</span></div>
            </div>
            <div class="kpi-card" onclick="showDetails('attendance')">
                <div class="kpi-icon" style="color: #ff9500;"><i class="fas fa-calendar-check"></i></div>
                <div class="kpi-info"><span class="kpi-title">O'rtacha Davomat</span><span class="kpi-value">${attendancePercent}%</span></div>
            </div>
            <div class="kpi-card" onclick="showDetails('debt')">
                <div class="kpi-icon" style="color: #ff3b30;"><i class="fas fa-exclamation-circle"></i></div>
                <div class="kpi-info"><span class="kpi-title">Umumiy Qarzdorlik</span><span class="kpi-value" style="color: ${totalDebt > 0 ? '#ff3b30' : 'inherit'}">${totalDebt.toLocaleString('uz-UZ')}</span></div>
            </div>
            <div class="kpi-card" onclick="openCalcHistory()" title="Kalkulyator tarixini ochish">
                <div class="kpi-icon" style="color: #af52de;"><i class="fas fa-history"></i></div>
                <div class="kpi-info"><span class="kpi-title">Tarix</span><span class="kpi-value" id="calcHistoryCount">${getCalcHistory().length} ta</span></div>
            </div>
        </div>

        <div class="charts-grid">
            <div class="chart-card">
                <div class="chart-header">
                    <div class="chart-title"><i class="fas fa-chart-line"></i> Kunlik Daromad Dinamikasi</div>
                    <input type="month" id="revenueMonthPicker" value="${currentMonthStr}">
                </div>
                <div class="chart-body"><canvas id="revenueChart"></canvas></div>
            </div>
            <div class="chart-card occupancy-card">
                <div class="chart-header"><div class="chart-title"><i class="fas fa-users-cog"></i> Guruhlar To'lishi</div></div>
                <div class="chart-body">
                    <div class="occupancy-list">${renderOccupancy()}</div>
                </div>
            </div>
        </div>

        <div class="table-card">
            <div class="table-header">
                <div class="table-title"><i class="fas fa-file-invoice-dollar"></i> Qarzdorlar Ro'yxati (${debtors.length} ta)</div>
                <button class="btn-action btn-excel" onclick="alert('Excel fayl yuklanmoqda...')"><i class="fas fa-file-excel"></i> Excelga yuklash</button>
            </div>
            <div class="table-responsive">
                <table>
                    <thead><tr><th>O'quvchi</th><th>Telefon</th><th>Qarz Miqdori</th></tr></thead>
                    <tbody>
                        ${debtors.length === 0 ? '<tr><td colspan="3" style="text-align:center; padding: 20px;">Qarzdorlar yo\'q</td></tr>' : 
                        debtors.slice(0, 10).map(d => `
                            <tr>
                                <td><strong>${d.fullName}</strong></td>
                                <td>${d.phone || 'N/A'}</td>
                                <td style="color: #ff3b30; font-weight: 700;">${debtOf(d).toLocaleString('uz-UZ')} so'm</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;

    renderRevenueChart();
    const monthPicker = document.getElementById('revenueMonthPicker');
    if (monthPicker) {
        monthPicker.addEventListener('change', renderRevenueChart);
    }
}

function renderOccupancy() {
    if (currentData.groups.length === 0) return '<p style="color:var(--text-muted);font-size:0.85rem; text-align:center; padding:20px;">Guruhlar yo\'q</p>';
    return currentData.groups.map(g => {
        const count = g.studentCount || 0;
        const max = 15;
        let percent = Math.round((count / max) * 100);
        if (percent > 100) percent = 100;
        return `
            <div class="occupancy-item">
                <div class="occupancy-header"><span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width: 70%;">${g.name}</span> <span>${count} / ${max}</span></div>
                <div class="occupancy-bar-bg"><div class="occupancy-bar-fill" style="width: ${percent}%;"></div></div>
            </div>
        `;
    }).join('');
}

// ⭐ KUNLIK GRAFIK VA KUNLAR SONINI HISOLASH
function renderRevenueChart() {
    const canvas = document.getElementById('revenueChart');
    if (!canvas) return;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#aeaeb2' : '#48484a';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)';
    
    if (revenueChartInstance) revenueChartInstance.destroy();

    const monthPicker = document.getElementById('revenueMonthPicker');
    let selectedMonth = monthPicker ? monthPicker.value : ''; 
    
    if (!selectedMonth) {
        const now = new Date();
        selectedMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        if (monthPicker) monthPicker.value = selectedMonth;
    }

    const [year, month] = selectedMonth.split('-');
    
    // ⭐ TUZATILDI: parseInt qo'shildi va to'g'ri oy kunlari hisoblanadi
    const daysInMonth = new Date(parseInt(year), parseInt(month), 0).getDate();
    
    const labels = [];
    for (let i = 1; i <= daysInMonth; i++) labels.push(i);

    const data = new Array(daysInMonth).fill(0);
    const zararData = new Array(daysInMonth).fill(0);
    const put = (arr, p) => {
        const d = new Date(p.paidAt || p.createdAt);
        if (d.getFullYear() == year && (d.getMonth() + 1) == month) arr[d.getDate() - 1] += (Number(p.amount) || 0);
    };
    currentData.payments.forEach(p => {
        if (isIncome(p)) put(data, p);
        if (isZarar(p)) put(zararData, p);
    });
    staffZararRows().forEach(p => put(zararData, p));

    const ctx = canvas.getContext('2d');

    revenueChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Kunlik tushum (foyda)',
                data: data,
                borderColor: '#f1c40f', 
                backgroundColor: '#ffffff',
                pointBorderColor: '#f1c40f',
                pointBorderWidth: 2,
                pointRadius: 3,
                pointHoverRadius: 5,
                borderWidth: 2,
                fill: false,
                tension: 0
            }, {
                label: 'Zarar',
                data: zararData,
                borderColor: '#ff3b30',
                backgroundColor: '#ffffff',
                pointBorderColor: '#ff3b30',
                pointBorderWidth: 2,
                pointRadius: 3,
                pointHoverRadius: 5,
                borderWidth: 2,
                fill: false,
                tension: 0
            }]
        },
        options: {
            responsive: true, 
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: { 
                legend: { display: true, labels: { color: textColor, boxWidth: 12 } },
                tooltip: {
                    backgroundColor: isDark ? 'rgba(30, 30, 35, 0.9)' : 'rgba(255, 255, 255, 0.9)',
                    titleColor: isDark ? '#fff' : '#000',
                    bodyColor: isDark ? '#fff' : '#000',
                    callbacks: {
                        title: function(context) {
                            return `${context[0].label}-kun, ${month}.${year}`;
                        },
                        label: function(context) {
                            return context.dataset.label + ': ' + context.parsed.y.toLocaleString('uz-UZ') + ' so\'m';
                        }
                    }
                }
            },
            scales: {
                y: { 
                    beginAtZero: true, 
                    grid: { color: gridColor, drawBorder: false }, 
                    ticks: { 
                        color: textColor,
                        callback: function(value) {
                            if (value >= 1000000) return (value/1000000) + ' mln';
                            if (value >= 1000) return (value/1000) + ' ming';
                            return value;
                        }
                    } 
                },
                x: { 
                    grid: { display: true, color: gridColor, drawBorder: false }, 
                    ticks: { 
                        color: textColor,
                        autoSkip: false, // ⭐ Avtomatik yashirishni o'chiramiz
                        maxRotation: 0,
                        callback: function(value, index, values) {
                            // ⭐ Oxirgi kunni har doim ko'rsatamiz (masalan 30 yoki 31)
                            if (index === values.length - 1) return this.getLabelForValue(value);
                            // Qolganlarini 2 tadan ko'rsatamiz (1, 3, 5...)
                            return index % 2 === 0 ? this.getLabelForValue(value) : '';
                        }
                    } 
                }
            }
        }
    });
}

function showDetails(type) {
    const modal = document.getElementById('detailsModal');
    const title = document.getElementById('modalTitle');
    const body = document.getElementById('modalBody');
    if (!modal || !title || !body) return;

    if (type === 'revenue') {
        title.innerHTML = '<i class="fas fa-wallet" style="color:#34c759;"></i> Daromad Tafsilotlari';
        let html = '<h4 style="margin-bottom:12px;font-size:0.9rem;">Oxirgi 5 ta to\'lov:</h4>';
        const recent = currentData.payments.filter(isIncome).sort((a,b)=>new Date(b.paidAt)-new Date(a.paidAt)).slice(0,5);
        if(recent.length === 0) html += '<p style="text-align:center; color:var(--text-muted);">To\'lovlar yo\'q</p>';
        recent.forEach(p => {
            html += `<div class="modal-list-item"><span>${reportPaymentType(p) === 'other_income' ? ('Boshqa' + (p.note ? ': ' + p.note : '')) : (p.studentName || 'O\'quvchi')}</span> <strong>+${(p.amount||0).toLocaleString('uz-UZ')} so'm</strong></div>`;
        });
        body.innerHTML = html;
    } 
    else if (type === 'zarar') {
        title.innerHTML = '<i class="fas fa-arrow-trend-down" style="color:#ff9500;"></i> Zarar Tafsilotlari';
        const rows = currentData.payments.filter(isZarar).map(p => ({ name: p.teacherName || p.staffName || 'Maosh', amount: p.amount, at: p.paidAt || p.createdAt }))
            .concat(staffZararRows().map(p => ({ name: p.staffName || 'Xodim', amount: p.amount, at: p.paidAt || p.createdAt })))
            .sort((a,b) => new Date(b.at) - new Date(a.at)).slice(0,5);
        let html = '<h4 style="margin-bottom:12px;font-size:0.9rem;">Oxirgi chiqimlar (o\'qituvchi/xodim maoshlari):</h4>';
        if (!rows.length) html += '<p style="text-align:center; color:var(--text-muted);">Chiqimlar yo\'q</p>';
        rows.forEach(p => { html += `<div class="modal-list-item"><span>${p.name}</span> <strong style="color:#ff9500;">-${(Number(p.amount)||0).toLocaleString('uz-UZ')} so'm</strong></div>`; });
        body.innerHTML = html;
    }
    else if (type === 'students') {
        title.innerHTML = '<i class="fas fa-users" style="color:#007aff;"></i> Faol O\'quvchilar';
        let html = '<h4 style="margin-bottom:12px;font-size:0.9rem;">Oxirgi qo\'shilganlar:</h4>';
        const recent = currentData.students.filter(s=>s.status==='active').sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5);
        if(recent.length === 0) html += '<p style="text-align:center; color:var(--text-muted);">O\'quvchilar yo\'q</p>';
        recent.forEach(s => {
            const dateStr = s.createdAt ? formatUzDateNumeric(s.createdAt) : '-';
            html += `<div class="modal-list-item"><span>${s.fullName}</span> <span style="color:var(--text-muted); font-size:0.8rem;">${dateStr}</span></div>`;
        });
        body.innerHTML = html;
    }
    else if (type === 'debt') {
        title.innerHTML = '<i class="fas fa-exclamation-circle" style="color:#ff3b30;"></i> Eng Katta Qarzdorlar';
        let html = '';
        const debtOf2 = s => Number(s.unpaidDebtAmount ?? s.remaining ?? 0) || 0;
        const debtors = currentData.students.filter(s=>debtOf2(s)>0).sort((a,b)=>debtOf2(b)-debtOf2(a)).slice(0,5);
        if(debtors.length===0) html = '<p style="text-align:center;color:var(--color-success); padding:20px;">Barcha to\'lovlar qilingan! ✅</p>';
        debtors.forEach(s => {
            html += `<div class="modal-list-item"><span>${s.fullName}</span> <strong style="color:#ff3b30;">${debtOf2(s).toLocaleString('uz-UZ')} so'm</strong></div>`;
        });
        body.innerHTML = html;
    }
    else if (type === 'attendance') {
        title.innerHTML = '<i class="fas fa-calendar-check" style="color:#ff9500;"></i> Davomat Tafsilotlari';
        const now = new Date();
        const currentMonthAtt = currentData.attendances.filter(a => {
            if(!a.date) return false;
            const d = new Date(a.date);
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        });
        const present = currentMonthAtt.filter(a => a.attendance === 'present').length;
        const absent = currentMonthAtt.filter(a => a.attendance === 'absent').length;
        const reason = currentMonthAtt.filter(a => a.attendance === 'absent_reason').length;
        const total = currentMonthAtt.length;

        body.innerHTML = `
            <h4 style="margin-bottom:16px; text-align:center;">Shu oy uchun ma'lumotlar</h4>
            <div class="modal-list-item"><span>✅ Keldi</span> <strong>${present} ta</strong></div>
            <div class="modal-list-item"><span>❌ Kelmadi</span> <strong>${absent} ta</strong></div>
            <div class="modal-list-item"><span>⚠️ Sababli</span> <strong>${reason} ta</strong></div>
            <div class="modal-list-item" style="border-top: 2px solid var(--border-color); margin-top:8px; padding-top:12px;">
                <span><strong>Jami belgilangan:</strong></span> <strong>${total} ta</strong>
            </div>
        `;
    }
    modal.classList.add('active');
}

function closeModal() { document.getElementById('detailsModal').classList.remove('active'); }

function showGlassToast(message) {
    const existing = document.querySelector('.glass-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'glass-toast';
    toast.innerHTML = `<i class="fas fa-check-circle" style="color: #34c759; font-size: 1.2rem;"></i> <span>${message}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 50);
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 400); }, 3000);
}

console.log('✅ reports.js yuklandi');
