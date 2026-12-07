// ============================================================
// STAFF - XODIMLAR (TO'LIQ TUZATILGAN v3.0)
// ⭐ YANGI: Skeleton Loading (faqat kontent qismi)
// ⭐ YANGI: Glassmorphism xabar (Yuklandi)
// ⭐ SAQLANGAN: Video va GIF cheksiz aylanishi
// ============================================================

let staffData = [];
let currentFilter = { search: '', position: 'all', status: 'all' };

// ============================================================
// THEME
// ============================================================
function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme');
    const newTheme = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);

    const headerBtn = document.getElementById('themeToggleBtn');
    if (headerBtn) {
        const moon = headerBtn.querySelector('.moon-icon');
        const sun = headerBtn.querySelector('.sun-icon');
        if (newTheme === 'dark') {
            if (moon) moon.style.display = 'none';
            if (sun) sun.style.display = 'block';
        } else {
            if (moon) moon.style.display = 'block';
            if (sun) sun.style.display = 'none';
        }
    }
}

function loadTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    const html = document.documentElement;
    html.setAttribute('data-theme', savedTheme);

    const headerBtn = document.getElementById('themeToggleBtn');
    if (headerBtn) {
        const moon = headerBtn.querySelector('.moon-icon');
        const sun = headerBtn.querySelector('.sun-icon');
        if (savedTheme === 'dark') {
            if (moon) moon.style.display = 'none';
            if (sun) sun.style.display = 'block';
        } else {
            if (moon) moon.style.display = 'block';
            if (sun) sun.style.display = 'none';
        }
    }
}

// ============================================================
// PUL FORMATI
// ============================================================
function formatMoney(amount) {
    if (!amount && amount !== 0) return '0 so\'m';
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return '0 so\'m';
    return num.toLocaleString('uz-UZ') + ' so\'m';
}

// ============================================================
// LAVOZIM LABELLARI
// ============================================================
const positionLabels = {
    'tozalovchi': 'Tozalovchi',
    'tamirlovchi': 'Tamirlovchi',
    'haydovchi': 'Haydovchi',
    'oshpaz': 'Oshpaz',
    'farrosh': 'Farrosh',
    'qorovul': 'Qorovul',
    'ofitsiant': 'Ofitsiant',
    'administrator': 'Administrator',
    'buxgalter': 'Buxgalter',
    'kotib': 'Kotib',
    'menejer': 'Menejer',
    'xodim': 'Xodim',
    'mutaxassis': 'Mutaxassis',
    'yordamchi': 'Yordamchi'
};

// ============================================================
// AVATAR HTML (Video va GIF bilan)
// ============================================================
function getStaffAvatarHtml(staff) {
    const initial = (staff.fullName || 'A').charAt(0).toUpperCase();

    if (staff.avatar && staff.avatar.trim() !== '') {
        if (staff.avatar.match(/\.(mp4|webm)$/i)) {
            return `
                <span class="avatar-wrapper">
                    <video src="${staff.avatar}" 
                           autoplay loop muted playsinline 
                           onended="this.play()" 
                           class="list-avatar" 
                           style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover; border: 2px solid var(--g-card-border);">
                    </video>
                </span>
            `;
        }
        return `
            <span class="avatar-wrapper">
                <img src="${staff.avatar}" 
                     class="list-avatar" 
                     alt="${staff.fullName}"
                     loading="lazy"
                     onerror="handleAvatarError(this, '${initial.replace(/'/g, "\\'")}')" />
            </span>
        `;
    }

    return `
        <span class="avatar-wrapper">
            <span class="list-avatar-initials">${initial}</span>
        </span>
    `;
}

window.handleAvatarError = function(imgEl, initial) {
    const wrapper = imgEl.closest('.avatar-wrapper');
    if (!wrapper) { imgEl.remove(); return; }
    wrapper.innerHTML = `<span class="list-avatar-initials">${initial}</span>`;
};

// ============================================================
// ⭐ YANGI: SKELETON LOADING (Faqat kontent qismi)
// ============================================================
function injectStaffSkeletonStyles() {
    if (document.getElementById('staffSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'staffSkeletonStyles';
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
            animation: shimmerStaff 1.5s infinite;
        }
        [data-theme="light"] .skeleton-box::after {
            background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent);
        }
        @keyframes shimmerStaff {
            100% { transform: translateX(100%); }
        }
        .skeleton-stat-card {
            height: 80px;
            border-radius: 12px;
            display: flex;
            padding: 16px;
            align-items: center;
            gap: 16px;
            border: 1px solid var(--border-color);
        }
        .skeleton-circle {
            width: 40px; height: 40px;
            border-radius: 50%;
            flex-shrink: 0;
        }
        .skeleton-line {
            height: 12px;
            border-radius: 6px;
            margin-bottom: 8px;
        }
        .skeleton-table-row {
            display: flex; gap: 16px; align-items: center;
            padding: 12px 16px; border-bottom: 1px solid var(--g-cell-border);
        }
    `;
    document.head.appendChild(style);
}

function showStaffSkeleton() {
    injectStaffSkeletonStyles();

    const container = document.querySelector('.staff-container');
    if (!container) return;

    // Haqiqiy elementlarni yashirish
    const stats = document.querySelector('.staff-stats');
    const toolbar = document.querySelector('.staff-toolbar');
    const tableWrapper = document.querySelector('.staff-table-wrapper');
    const salaryWarning = document.getElementById('salaryWarning');

    if (stats) stats.style.display = 'none';
    if (toolbar) toolbar.style.display = 'none';
    if (tableWrapper) tableWrapper.style.display = 'none';
    if (salaryWarning) salaryWarning.style.display = 'none';

    // Agar skelet allaqachon bo'lsa qaytaramiz
    if (document.getElementById('staffSkeleton')) return;

    const skeleton = document.createElement('div');
    skeleton.id = 'staffSkeleton';
    skeleton.style.cssText = 'width: 100%; animation: fadeInSkeleton 0.3s ease;';

    // 4 ta Stat karta uchun skelet
    let statCards = '';
    for (let i = 0; i < 4; i++) {
        statCards += `
            <div class="skeleton-stat-card">
                <div class="skeleton-box skeleton-circle"></div>
                <div style="flex:1;">
                    <div class="skeleton-box skeleton-line" style="width: 40%; margin-bottom: 8px;"></div>
                    <div class="skeleton-box skeleton-line" style="width: 60%; height: 18px;"></div>
                </div>
            </div>
        `;
    }

    // Jadval qatorlari uchun skelet
    let tableRows = '';
    for (let i = 0; i < 5; i++) {
        tableRows += `
            <div class="skeleton-table-row">
                <div class="skeleton-box skeleton-circle" style="width:30px; height:30px;"></div>
                <div class="skeleton-box skeleton-line" style="width: 20%;"></div>
                <div class="skeleton-box skeleton-line" style="width: 15%;"></div>
                <div class="skeleton-box skeleton-line" style="width: 15%;"></div>
                <div class="skeleton-box skeleton-line" style="width: 10%;"></div>
                <div class="skeleton-box skeleton-line" style="width: 10%; margin-left:auto;"></div>
            </div>
        `;
    }

    skeleton.innerHTML = `
        <!-- Statistikalar -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px;">
            ${statCards}
        </div>

        <!-- Qidiruv va tugmalar -->
        <div style="display: flex; gap: 12px; margin-bottom: 16px; align-items: center;">
            <div class="skeleton-box" style="flex: 1; height: 40px;"></div>
            <div class="skeleton-box" style="width: 150px; height: 40px;"></div>
            <div class="skeleton-box" style="width: 150px; height: 40px;"></div>
            <div class="skeleton-box" style="width: 120px; height: 40px;"></div>
        </div>

        <!-- Jadval -->
        <div style="border: 1px solid var(--g-card-border); border-radius: 12px; overflow: hidden; background: var(--g-card-bg);">
            <div style="padding: 16px; background: var(--g-head-bg); border-bottom: 1px solid var(--g-card-border);">
                <div class="skeleton-box" style="height: 20px; width: 100%;"></div>
            </div>
            <div>
                ${tableRows}
            </div>
        </div>
    `;

    // Animatsiya uslubini qo'shish
    if (!document.getElementById('skeletonFadeStyle')) {
        const style = document.createElement('style');
        style.id = 'skeletonFadeStyle';
        style.textContent = `@keyframes fadeInSkeleton { from { opacity: 0; } to { opacity: 1; } }`;
        document.head.appendChild(style);
    }

    container.appendChild(skeleton);
}

function hideStaffSkeleton() {
    const skeleton = document.getElementById('staffSkeleton');
    if (skeleton) skeleton.remove();

    // Haqiqiy elementlarni qayta ko'rsatish
    const stats = document.querySelector('.staff-stats');
    const toolbar = document.querySelector('.staff-toolbar');
    const tableWrapper = document.querySelector('.staff-table-wrapper');

    if (stats) stats.style.display = 'grid';
    if (toolbar) toolbar.style.display = 'flex';
    if (tableWrapper) tableWrapper.style.display = 'block';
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
// STAFF YUKLASH
// ============================================================
async function loadStaff() {
    // ⭐ Skeletni ko'rsatish
    showStaffSkeleton();

    try {
        const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        if (!token) {
            window.location.href = 'index.html';
            return;
        }

        console.log('📡 Staff so\'rovi yuborilmoqda...');

        const response = await fetch(window.__API_BASE_URL__ + '/api/staff', {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                Auth.logout();
                return;
            }
            throw new Error('Server xatosi: ' + response.status);
        }

        const data = await response.json();

        // ⭐ Skeletni yashirish
        hideStaffSkeleton();

        if (data.success) {
            staffData = data.data || [];
            renderStaff(staffData);
            updateStats(staffData);
            
            // ⭐ Glassmorphism xabar
            setTimeout(() => showGlassToast('Xodimlar yuklandi'), 300);
        } else {
            showError(data.message || 'Ma\'lumotlar yuklanmadi');
            staffData = [];
            renderStaff([]);
            updateStats([]);
        }
    } catch (error) {
        console.error('❌ Staff yuklash xatosi:', error);
        
        // ⭐ Xatolik bo'lsa ham skeletni yopamiz
        hideStaffSkeleton();
        
        showError('Server bilan bog\'lanib bo\'lmadi. Iltimos, qayta urinib ko\'ring.');
        staffData = [];
        renderStaff([]);
        updateStats([]);
    }
}

// ============================================================
// STATISTIKA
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

    checkSalaryWarnings(staff);
}

// ============================================================
// MAOSH OGOHLANTIRISHI
// ============================================================
function checkSalaryWarnings(staff) {
    const warningEl = document.getElementById('salaryWarning');
    const warningText = document.getElementById('salaryWarningText');
    if (!warningEl || !warningText) return;

    const now = new Date();
    const currentMonth = now.getMonth();
    const monthNames = ['Yanvar', 'Fevral', 'Mart', 'April', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
    const monthName = monthNames[currentMonth];

    let warnings = [];

    staff.forEach(s => {
        if (s.status !== 'active') return;
        const salary = s.salary || 0;
        const paidAmount = s.paidAmount || 0;
        const remaining = salary - paidAmount;

        if (remaining > 0) {
            warnings.push({
                name: s.fullName,
                position: s.position,
                salary: salary,
                paid: paidAmount,
                remaining: remaining,
                month: monthName
            });
        }
    });

    if (warnings.length > 0) {
        warningEl.classList.add('show');
        let html = '<i class="fas fa-exclamation-triangle"></i> ';
        html += warnings.map(w =>
            `<strong>${w.name}</strong> (${positionLabels[w.position] || w.position}): ` +
            `${formatMoney(w.salary)} dan ${formatMoney(w.paid)} to'langan, ` +
            `<span style="color: #d32f2f;">${formatMoney(w.remaining)} qoldi</span> ` +
            `(${w.month})`
        ).join('<br>');
        warningText.innerHTML = html;
    } else {
        warningEl.classList.remove('show');
    }
}

// ============================================================
// RENDER
// ============================================================
function renderStaff(staff) {
    const tbody = document.getElementById('staffTableBody');
    if (!tbody) return;

    if (!staff || staff.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7">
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

    tbody.innerHTML = staff.map((s, index) => {
        const statusClass = s.status === 'active' ? 'active' : s.status === 'frozen' ? 'frozen' : 'inactive';
        const statusLabel = s.status === 'active' ? '✅ Faol' : s.status === 'frozen' ? '❄️ Muzlatilgan' : '⛔ Faol emas';

        return `
            <tr>
                <td>${index + 1}</td>
                <td>
                    <div class="staff-name-cell">
                        ${getStaffAvatarHtml(s)}
                        <span class="staff-name-text">${s.fullName || '-'}</span>
                    </div>
                </td>
                <td>${positionLabels[s.position] || s.position || '-'}</td>
                <td>
                    <span class="phone-text">${s.phone || '-'}</span>
                </td>
                <td>
                    <span class="salary-text">${formatMoney(s.salary || 0)}</span>
                </td>
                <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
                <td>
                    <div class="actions-cell">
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

    // ⭐ GIF/Video tinimsiz aylanishi uchun
    if (window.MediaLoop) MediaLoop.scan(tbody);
}

// ============================================================
// FILTR
// ============================================================
function filterAndRenderStaff() {
    let filtered = staffData;

    if (currentFilter.search) {
        const searchLower = currentFilter.search.toLowerCase();
        filtered = filtered.filter(s =>
            s.fullName?.toLowerCase().includes(searchLower) ||
            s.position?.toLowerCase().includes(searchLower) ||
            s.phone?.includes(searchLower) ||
            (s._id && s._id.toString().toLowerCase().includes(searchLower))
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

// ============================================================
// O'CHIRISH
// ============================================================
async function deleteStaff(id) {
    if (!confirm('Haqiqatan ham bu xodimni o\'chirmoqchimisiz?')) return;

    try {
        const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        const response = await fetch(window.__API_BASE_URL__ + '/api/staff/' + id, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });

        const result = await response.json();

        if (result.success) {
            showSuccess('Xodim o\'chirildi!');
            await loadStaff();
        } else {
            showError(result.message || 'Xatolik yuz berdi!');
        }
    } catch (error) {
        console.error('❌ O\'chirish xatosi:', error);
        showError('Server xatosi! Qayta urinib ko\'ring.');
    }
}

// ============================================================
// EXCEL YUKLASH - XLSX
// ============================================================
function exportToExcel() {
    if (!staffData || staffData.length === 0) {
        showError('Eksport qilish uchun xodimlar mavjud emas!');
        return;
    }

    try {
        if (typeof XLSX === 'undefined') {
            console.warn('⚠️ SheetJS topilmadi, CSV yuklanadi');
            exportToCSV();
            return;
        }

        const rows = staffData.map((s, i) => ({
            '№': i + 1,
            'ID': s._id || '',
            'F.I.SH': s.fullName || '',
            'Lavozimi': positionLabels[s.position] || s.position || '',
            'Telefon': s.phone || '',
            'Oylik maosh (so\'m)': s.salary || 0,
            'Holati': s.status === 'active' ? 'Faol' : s.status === 'frozen' ? 'Muzlatilgan' : 'Faol emas',
            'Tug\'ilgan sana': s.birthDate || '',
            'Jinsi': s.gender === 'erkak' ? 'Erkak' : s.gender === 'ayol' ? 'Ayol' : (s.gender || ''),
            'Tavsif': s.description || '',
            'Qo\'shilgan sana': s.createdAt ? new Date(s.createdAt).toLocaleDateString('uz-UZ') : ''
        }));

        const worksheet = XLSX.utils.json_to_sheet(rows);

        worksheet['!cols'] = [
            { wch: 5 }, { wch: 28 }, { wch: 25 }, { wch: 15 }, { wch: 18 },
            { wch: 18 }, { wch: 12 }, { wch: 15 }, { wch: 10 }, { wch: 30 }, { wch: 15 }
        ];

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Xodimlar');

        const fileName = 'xodimlar_' + new Date().toISOString().split('T')[0] + '.xlsx';
        XLSX.writeFile(workbook, fileName);

        showSuccess('Excel fayl yuklandi! (' + rows.length + ' ta xodim)');
    } catch (error) {
        console.error('❌ Excel yuklash xatosi:', error);
        showError('Excel yuklashda xatolik! CSV formatda yuklanadi.');
        exportToCSV();
    }
}

function exportToCSV() {
    if (!staffData || staffData.length === 0) return;

    const headers = ['№', 'ID', 'F.I.SH', 'Lavozimi', 'Telefon', 'Oylik maosh', 'Holati', 'Tug\'ilgan sana', 'Jinsi', 'Tavsif', 'Qo\'shilgan sana'];

    const rows = staffData.map((s, i) => [
        i + 1, s._id || '', s.fullName || '',
        positionLabels[s.position] || s.position || '',
        s.phone || '', s.salary || 0,
        s.status === 'active' ? 'Faol' : s.status === 'frozen' ? 'Muzlatilgan' : 'Faol emas',
        s.birthDate || '',
        s.gender === 'erkak' ? 'Erkak' : s.gender === 'ayol' ? 'Ayol' : (s.gender || ''),
        s.description || '',
        s.createdAt ? new Date(s.createdAt).toLocaleDateString('uz-UZ') : ''
    ]);

    const escapeCSV = (val) => {
        const str = String(val ?? '');
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return '"' + str.replace(/"/g, '""') + '"';
        }
        return str;
    };

    let csv = headers.map(escapeCSV).join(',') + '\n';
    rows.forEach(row => { csv += row.map(escapeCSV).join(',') + '\n'; });

    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'xodimlar_' + new Date().toISOString().split('T')[0] + '.csv';
    link.click();
    URL.revokeObjectURL(link.href);

    showSuccess('CSV fayl yuklandi!');
}

// ============================================================
// CTRL + K / ESC
// ============================================================
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        const searchInput = document.getElementById('searchInput');
        if (!searchInput) return;

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            e.stopPropagation();
            searchInput.focus();
            searchInput.select();
            return;
        }

        if (e.key === 'Escape') {
            if (document.activeElement === searchInput) {
                e.preventDefault();
                searchInput.blur();
            }
        }
    }, true);
}

// ============================================================
// XABARLAR
// ============================================================
function showError(msg) {
    const div = document.createElement('div');
    div.style.cssText = `
        position: fixed; top: 20px; right: 20px; z-index: 99999;
        padding: 14px 18px; background: #fef2f2;
        border: 1px solid #fecaca; border-radius: 10px;
        color: #dc2626; max-width: 400px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.1);
        display: flex; align-items: center; gap: 10px;
        font-size: 0.85rem;
    `;
    div.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${msg}</span>
        <button onclick="this.parentElement.remove()" style="margin-left: auto; background: none; border: none; color: #dc2626; cursor: pointer; font-size: 1.1rem;">×</button>
    `;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 5000);
}

function showSuccess(msg) {
    const div = document.createElement('div');
    div.style.cssText = `
        position: fixed; top: 20px; right: 20px; z-index: 99999;
        padding: 14px 18px; background: #ecfdf5;
        border: 1px solid #a7f3d0; border-radius: 10px;
        color: #065f46; max-width: 400px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.1);
        display: flex; align-items: center; gap: 10px;
        font-size: 0.85rem;
    `;
    div.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${msg}</span>
        <button onclick="this.parentElement.remove()" style="margin-left: auto; background: none; border: none; color: #065f46; cursor: pointer; font-size: 1.1rem;">×</button>
    `;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

// ============================================================
// SAHIFA YUKLANGANDA
// ============================================================
document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    const user = Auth.getUser();
    if (user) {
        const userNameEl = document.getElementById('userName');
        const userInitialEl = document.getElementById('userInitial');
        if (userNameEl) userNameEl.textContent = user.fullName || 'Admin';
        if (userInitialEl) userInitialEl.textContent = Auth.getUserInitial();
    }

    loadTheme();

    const themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn) {
        const newBtn = themeBtn.cloneNode(true);
        themeBtn.parentNode.replaceChild(newBtn, themeBtn);
        newBtn.addEventListener('click', function(e) {
            e.preventDefault();
            toggleTheme();
        });
    }

    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            currentFilter.search = this.value.toLowerCase();
            filterAndRenderStaff();
        });
    }

    const positionFilter = document.getElementById('positionFilter');
    if (positionFilter) {
        positionFilter.addEventListener('change', function() {
            currentFilter.position = this.value;
            filterAndRenderStaff();
        });
    }

    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) {
        statusFilter.addEventListener('change', function() {
            currentFilter.status = this.value;
            filterAndRenderStaff();
        });
    }

    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportToExcel);
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            if (confirm('Haqiqatan ham chiqmoqchimisiz?')) {
                Auth.logout();
            }
        });
    }

    setupKeyboardShortcuts();
    
    // ⭐ Dastlabki yuklash
    loadStaff();
});

console.log('✅ staff.js yuklandi (v3.0 — Skeleton Loading va Glassmorphism)');

// ============================================================
// STAFF MAOSH RO'YXATI (YANGI FUNKSIYA)
// ============================================================
(function initStaffPayrollList(){async function refresh(){const s=await API.getStaff({},false),sp=await API.getAllStaffPayments({limit:1000});const staff=s.data||[];const pays=sp.data||[];let panel=document.getElementById('staffPayrollPanel');if(!panel){panel=document.createElement('div');panel.id='staffPayrollPanel';panel.style.cssText='margin:12px 0;padding:12px;border-radius:12px;background:var(--bg-card);border:1px solid var(--border-color);display:flex;gap:16px;flex-wrap:wrap';const main=document.querySelector('main')||document.body;main.prepend(panel);}let due=0,amount=0;staff.forEach(e=>{const r=PayrollEngine.calculateCycleStatus(e,pays,Date.now(),'staff');due+=r.dueCount;amount+=r.totalDebt;});panel.innerHTML=`<b>Jami to'lovga kelgan: ${due} ta</b><b>Jami qarz: ${amount.toLocaleString('uz-UZ')} so'm</b>`;}refresh();setInterval(refresh,1000);})();
