// ============================================================
// TEACHER PANEL — O'QITUVCHI PANELI (v3.1)
// ⭐ Dars jadvali yo'q bo'lsa qulflanadi, "Qulfni ochish" bor
// ============================================================

const API_BASE = window.__API_BASE_URL__ || 'https://cloud-api-lb.xojiakbarxasanboyev28.workers.dev';

let teacherToken = null;
let teacherData = null;
let groupsData = [];
let currentGroupId = null;
let confirmCallback = null;
let currentSection = 'groups';
let forceUnlockTeacherPanel = false; // ⭐ Qulfni ochish holati

// ═══════════════════════════════════════════════════════════
// YORDAMCHI FUNKSIYALAR
// ═══════════════════════════════════════════════════════════
function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getTodayDateStr() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getTodayDayName() {
    const days = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
    return days[new Date().getDay()];
}

function formatDateUz(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear();
}

function normalizePhone(input) {
    if (!input) return '';
    let digits = String(input).replace(/\D/g, '');

    if (digits.startsWith('998') && digits.length === 12) {
        return '+' + digits;
    }
    if (digits.length === 9) {
        return '+998' + digits;
    }
    if (digits.startsWith('8') && digits.length === 10) {
        return '+998' + digits.slice(1);
    }
    return '+' + digits;
}

// ═══════════════════════════════════════════════════════════
// TOAST
// ═══════════════════════════════════════════════════════════
function showToast(message, type = 'error') {
    document.querySelectorAll('.tp-toast').forEach(t => t.remove());

    const colors = {
        error: { bg: '#fef2f2', border: '#fecaca', color: '#dc2626', icon: 'fa-exclamation-circle' },
        success: { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46', icon: 'fa-check-circle' },
        info: { bg: '#eff6ff', border: '#bfdbfe', color: '#1e40af', icon: 'fa-info-circle' }
    };
    const c = colors[type] || colors.error;

    const toast = document.createElement('div');
    toast.className = 'tp-toast';
    toast.style.cssText = `
        position: fixed; top: 20px; right: 20px; z-index: 999999;
        padding: 14px 18px; background: ${c.bg};
        border: 1px solid ${c.border}; border-radius: 12px;
        color: ${c.color}; max-width: 400px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.15);
        display: flex; align-items: center; gap: 10px;
        font-size: 0.88rem; font-family: 'Inter', sans-serif;
        animation: tpToastSlide 0.3s ease;
    `;
    toast.innerHTML = `
        <i class="fas ${c.icon}" style="font-size:1.1rem;"></i>
        <span style="flex:1;word-break:break-word;">${escapeHtml(message)}</span>
        <button onclick="this.parentElement.remove()" style="background:none;border:none;color:${c.color};cursor:pointer;font-size:1.2rem;padding:0 4px;line-height:1;">×</button>
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
        if (toast.parentElement) {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }
    }, type === 'success' ? 2500 : 4000);
}

// ═══════════════════════════════════════════════════════════
// LOADING OVERLAY
// ═══════════════════════════════════════════════════════════
function showLoading(text = 'Yuklanmoqda...') {
    const overlay = document.getElementById('loadingOverlay');
    const textEl = document.getElementById('loadingText');
    if (textEl) textEl.textContent = text;
    if (overlay) overlay.classList.add('show');
}

function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.classList.remove('show');
}

// ═══════════════════════════════════════════════════════════
// THEME TOGGLE
// ═══════════════════════════════════════════════════════════
function initTheme() {
    const html = document.documentElement;
    const saved = localStorage.getItem('theme') || 'light';
    html.setAttribute('data-theme', saved);

    const toggle = document.getElementById('tpThemeToggle');
    if (!toggle) return;

    function updateIcons(theme) {
        const moon = toggle.querySelector('.moon-icon');
        const sun = toggle.querySelector('.sun-icon');
        if (theme === 'dark') {
            if (moon) moon.style.display = 'none';
            if (sun) sun.style.display = 'block';
        } else {
            if (moon) moon.style.display = 'block';
            if (sun) sun.style.display = 'none';
        }
    }

    updateIcons(saved);

    toggle.addEventListener('click', () => {
        const cur = html.getAttribute('data-theme');
        const next = cur === 'dark' ? 'light' : 'dark';
        html.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        updateIcons(next);
    });
}

// ═══════════════════════════════════════════════════════════
// DOMContentLoaded
// ═══════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Teacher Panel yuklanmoqda...');

    initTheme();

    const savedToken = localStorage.getItem('teacherToken');
    const savedUser = localStorage.getItem('teacherUser');

    if (savedToken && savedUser) {
        try {
            teacherToken = savedToken;
            teacherData = JSON.parse(savedUser);
            console.log('✅ Saqlangan sessiya topildi:', teacherData.fullName);
            showMainScreen();
            loadGroups();
            return;
        } catch (e) {
            console.error('❌ Saqlangan sessiya xato:', e);
            localStorage.removeItem('teacherToken');
            localStorage.removeItem('teacherUser');
        }
    }

    setupLoginForm();
});

// ═══════════════════════════════════════════════════════════
// LOGIN FORMASI
// ═══════════════════════════════════════════════════════════
function setupLoginForm() {
    const form = document.getElementById('teacherLoginForm');
    const passwordToggle = document.getElementById('loginPasswordToggle');
    const passwordInput = document.getElementById('loginPassword');

    if (passwordToggle && passwordInput) {
        passwordToggle.addEventListener('click', () => {
            const type = passwordInput.type === 'password' ? 'text' : 'password';
            passwordInput.type = type;
            const icon = passwordToggle.querySelector('i');
            if (icon) icon.className = type === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
        });
    }

    const phoneInput = document.getElementById('loginPhone');
    if (phoneInput) {
        phoneInput.addEventListener('input', function(e) {
            let val = this.value.replace(/[^\d\s]/g, '');
            const digits = val.replace(/\D/g, '').slice(0, 9);
            let formatted = '';
            if (digits.length > 0) formatted = digits.slice(0, 2);
            if (digits.length > 2) formatted += ' ' + digits.slice(2, 5);
            if (digits.length > 5) formatted += ' ' + digits.slice(5, 7);
            if (digits.length > 7) formatted += ' ' + digits.slice(7, 9);
            this.value = formatted;
        });
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await handleLogin();
        });
    }
}

// ═══════════════════════════════════════════════════════════
// LOGIN
// ═══════════════════════════════════════════════════════════
async function handleLogin() {
    const phoneInput = document.getElementById('loginPhone');
    const passwordInput = document.getElementById('loginPassword');
    const loginBtn = document.getElementById('teacherLoginBtn');
    const errorDiv = document.getElementById('loginError');
    const errorText = document.getElementById('loginErrorText');

    const rawPhone = phoneInput.value.trim();
    const password = passwordInput.value.trim();

    if (errorDiv) errorDiv.classList.remove('show');

    if (!rawPhone || !password) {
        if (errorText) errorText.textContent = 'Telefon va parolni kiriting!';
        if (errorDiv) errorDiv.classList.add('show');
        return;
    }

    const normalizedPhone = normalizePhone(rawPhone);
    const digits = normalizedPhone.replace(/\D/g, '');

    if (digits.length < 12) {
        if (errorText) errorText.textContent = 'Telefon raqam to\'liq emas!';
        if (errorDiv) errorDiv.classList.add('show');
        return;
    }

    const originalHtml = loginBtn.innerHTML;
    loginBtn.disabled = true;
    loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Kirish...</span>';

    try {
        const response = await fetch(`${API_BASE}/api/teacher-panel/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ phone: normalizedPhone, password: password })
        });

        const data = await response.json();

        if (data.success && data.token) {
            localStorage.setItem('teacherToken', data.token);
            localStorage.setItem('teacherUser', JSON.stringify(data.teacher));

            teacherToken = data.token;
            teacherData = data.teacher;
            groupsData = data.groups || [];

            showToast(`Xush kelibsiz, ${data.teacher.fullName}!`, 'success');

            setTimeout(() => {
                showMainScreen();
                renderGroups();
                updateStats();
                updateSelfAttendanceUI();
            }, 400);

        } else {
            if (errorText) errorText.textContent = data.message || 'Telefon yoki parol noto\'g\'ri!';
            if (errorDiv) errorDiv.classList.add('show');
            loginBtn.disabled = false;
            loginBtn.innerHTML = originalHtml;
        }

    } catch (error) {
        console.error('❌ Login xatosi:', error);
        if (errorText) errorText.textContent = 'Tarmoq xatosi! Qayta urinib ko\'ring.';
        if (errorDiv) errorDiv.classList.add('show');
        loginBtn.disabled = false;
        loginBtn.innerHTML = originalHtml;
    }
}

// ═══════════════════════════════════════════════════════════
// ASOSIY EKRANGA O'TISH
// ═══════════════════════════════════════════════════════════
function showMainScreen() {
    const loginScreen = document.getElementById('loginScreen');
    const mainScreen = document.getElementById('mainScreen');

    if (loginScreen) loginScreen.style.display = 'none';
    if (mainScreen) mainScreen.style.display = 'block';

    const nameEl = document.getElementById('headerTeacherName');
    const subjectEl = document.getElementById('headerTeacherSubject');
    const avatarEl = document.getElementById('headerAvatar');

    if (nameEl) nameEl.textContent = teacherData.fullName || 'O\'qituvchi';
    if (subjectEl) subjectEl.textContent = teacherData.subject || 'Fan';
    if (avatarEl) {
        if (teacherData.avatar) {
            avatarEl.style.background = `url('${teacherData.avatar}') center/cover`;
            avatarEl.textContent = '';
        } else {
            const initial = (teacherData.fullName || 'A').charAt(0).toUpperCase();
            avatarEl.textContent = initial;
        }
    }

    setupBottomNav();

    const logoutBtn = document.getElementById('tpLogoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

    const sendAllBtn = document.getElementById('sendAllGroupsBtn');
    if (sendAllBtn) sendAllBtn.addEventListener('click', sendAllGroups);

    const selfReasonInput = document.getElementById('selfReasonInput');
    if (selfReasonInput) {
        selfReasonInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); saveSelfReason(); }
        });
    }
}

// ═══════════════════════════════════════════════════════════
// BOTTOM NAVIGATION
// ═══════════════════════════════════════════════════════════
function setupBottomNav() {
    document.querySelectorAll('.tp-nav-item').forEach(btn => {
        btn.addEventListener('click', function() {
            const section = this.dataset.section;
            switchSection(section);
        });
    });
}

function switchSection(section) {
    currentSection = section;

    document.querySelectorAll('.tp-nav-item').forEach(b => {
        b.classList.toggle('active', b.dataset.section === section);
    });

    if (section === 'self') {
        const selfSection = document.querySelector('.tp-self-attendance');
        if (selfSection) selfSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (section === 'groups') {
        const groupsSection = document.getElementById('groupsList');
        if (groupsSection) groupsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (section === 'help') {
        const helpSection = document.querySelector('.tp-help-section');
        if (helpSection) helpSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

// ═══════════════════════════════════════════════════════════
// LOGOUT
// ═══════════════════════════════════════════════════════════
function handleLogout() {
    showConfirm(
        'Haqiqatan ham chiqmoqchimisiz?',
        () => {
            localStorage.removeItem('teacherToken');
            localStorage.removeItem('teacherUser');
            window.location.reload();
        }
    );
}

// ═══════════════════════════════════════════════════════════
// GURUHLARNI YUKLASH
// ═══════════════════════════════════════════════════════════
async function loadGroups() {
    try {
        const response = await fetch(`${API_BASE}/api/teacher-panel/my-groups`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${teacherToken}`, 'Accept': 'application/json' }
        });

        const data = await response.json();

        if (data.success) {
            groupsData = data.data || [];
            renderGroups();
            updateStats();
            updateSelfAttendanceUI();
        } else {
            showToast(data.message || 'Guruhlar yuklanmadi', 'error');
        }

    } catch (error) {
        console.error('❌ Guruhlar xatosi:', error);
        showToast('Tarmoq xatosi!', 'error');
    }
}

// ═══════════════════════════════════════════════════════════
// GURUHLARNI RENDER
// ═══════════════════════════════════════════════════════════
function renderGroups() {
    const container = document.getElementById('groupsList');
    if (!container) return;

    if (groupsData.length === 0) {
        container.innerHTML = `
            <div class="tp-empty">
                <div class="tp-empty-icon"><i class="fas fa-users-slash"></i></div>
                <h3>Guruhlaringiz yo'q</h3>
                <p>Administrator sizga guruh biriktirishi kerak</p>
            </div>
        `;
        return;
    }

    const todayName = getTodayDayName();

    container.innerHTML = groupsData.map(group => {
        const todayLessons = (group.schedule || []).filter(l => l.day === todayName);

        let lessonsHtml = '';
        if (todayLessons.length > 0) {
            lessonsHtml = todayLessons.map(l =>
                `<span class="tp-lesson-chip">
                    <i class="fas fa-clock"></i>
                    ${escapeHtml(l.startTime)}-${escapeHtml(l.endTime)}
                    ${l.room ? ` • ${escapeHtml(l.room)}` : ''}
                </span>`
            ).join('');
        } else {
            lessonsHtml = `<span class="tp-lesson-empty" style="color:var(--color-warning);"><i class="fas fa-lock"></i> Bugun dars yo'q (Qulflangan)</span>`;
        }

        const total = group.students ? group.students.length : 0;
        const present = (group.students || []).filter(s => s.attendance === 'present').length;
        const absent = (group.students || []).filter(s => s.attendance === 'absent').length;
        const reason = (group.students || []).filter(s => s.attendance === 'absent_reason').length;
        const notMarked = (group.students || []).filter(s => !s.attendance).length;

        const percent = total > 0 ? Math.round((present / total) * 100) : 0;

        return `
            <div class="tp-group-card" onclick="openGroupModal('${group._id}')">
                <div class="tp-group-header">
                    <div class="tp-group-avatar">${(group.name || 'G').charAt(0).toUpperCase()}</div>
                    <div class="tp-group-info">
                        <div class="tp-group-name">${escapeHtml(group.name)}</div>
                        <div class="tp-group-meta">
                            <i class="fas fa-users"></i> ${total} o'quvchi
                        </div>
                    </div>
                    <div class="tp-group-arrow"><i class="fas fa-chevron-right"></i></div>
                </div>

                ${group.description ? `<div class="tp-group-description">${escapeHtml(group.description)}</div>` : ''}

                <div class="tp-group-lessons">
                    <div class="tp-group-lessons-label"><i class="fas fa-calendar-day"></i> Bugun:</div>
                    <div class="tp-group-lessons-chips">${lessonsHtml}</div>
                </div>

                <div class="tp-group-stats">
                    <div class="tp-group-stat present">
                        <div class="tp-group-stat-icon"><i class="fas fa-check"></i></div>
                        <div class="tp-group-stat-info">
                            <div class="tp-group-stat-value">${present}</div>
                            <div class="tp-group-stat-label">Keldi</div>
                        </div>
                    </div>
                    <div class="tp-group-stat reason">
                        <div class="tp-group-stat-icon"><i class="fas fa-exclamation-circle"></i></div>
                        <div class="tp-group-stat-info">
                            <div class="tp-group-stat-value">${reason}</div>
                            <div class="tp-group-stat-label">Sababli</div>
                        </div>
                    </div>
                    <div class="tp-group-stat absent">
                        <div class="tp-group-stat-icon"><i class="fas fa-times"></i></div>
                        <div class="tp-group-stat-info">
                            <div class="tp-group-stat-value">${absent}</div>
                            <div class="tp-group-stat-label">Kelmadi</div>
                        </div>
                    </div>
                    <div class="tp-group-stat not-marked">
                        <div class="tp-group-stat-icon"><i class="fas fa-clock"></i></div>
                        <div class="tp-group-stat-info">
                            <div class="tp-group-stat-value">${notMarked}</div>
                            <div class="tp-group-stat-label">Belgilanmagan</div>
                        </div>
                    </div>
                </div>

                <div class="tp-group-footer">
                    <div class="tp-group-percent">
                        <div class="tp-group-percent-bar">
                            <div class="tp-group-percent-fill" style="width:${percent}%;"></div>
                        </div>
                        <span>${percent}% davomat</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    const countBadge = document.getElementById('groupsCountBadge');
    if (countBadge) countBadge.textContent = `${groupsData.length} ta`;
}

// ═══════════════════════════════════════════════════════════
// STATISTIKA YANGILASH
// ═══════════════════════════════════════════════════════════
function updateStats() {
    const totalGroups = groupsData.length;
    let totalStudents = 0;
    let totalPresent = 0;
    let totalNotMarked = 0;

    groupsData.forEach(g => {
        const students = g.students || [];
        totalStudents += students.length;
        totalPresent += students.filter(s => s.attendance === 'present').length;
        totalNotMarked += students.filter(s => !s.attendance).length;
    });

    const el1 = document.getElementById('statGroupsCount');
    const el2 = document.getElementById('statStudentsCount');
    const el3 = document.getElementById('statPresentCount');
    const el4 = document.getElementById('statNotMarkedCount');

    if (el1) el1.textContent = totalGroups;
    if (el2) el2.textContent = totalStudents;
    if (el3) el3.textContent = totalPresent;
    if (el4) el4.textContent = totalNotMarked;

    const countBadge = document.getElementById('groupsCountBadge');
    if (countBadge) countBadge.textContent = `${totalGroups} ta`;
}

// ═══════════════════════════════════════════════════════════
// GURUH MODAL OCHISH
// ═══════════════════════════════════════════════════════════
async function openGroupModal(groupId) {
    currentGroupId = groupId;

    const group = groupsData.find(g => String(g._id) === String(groupId));
    if (!group) {
        showToast('Guruh topilmadi!', 'error');
        return;
    }

    const modal = document.getElementById('groupModal');
    const titleEl = document.getElementById('groupModalTitle');
    const bodyEl = document.getElementById('groupModalBody');
    const sendAllBtn = document.getElementById('groupSendAllBtn');

    if (!modal || !bodyEl) return;

    if (titleEl) {
        titleEl.innerHTML = `<i class="fas fa-users-cog"></i> ${escapeHtml(group.name)}`;
    }

    // ⭐ JADVALNI TEKSHIRISH
    const todayName = getTodayDayName();
    const todayLessons = (group.schedule || []).filter(l => l.day === todayName);

    // ⭐ AGAR DARS BO'LMASA VA QULF OCHILMAGAN BO'LSA
    if (todayLessons.length === 0 && !forceUnlockTeacherPanel) {
        bodyEl.innerHTML = `
            <div class="tp-modal-empty" style="padding: 40px 20px;">
                <div style="width:70px; height:70px; border-radius:50%; background:var(--bg-hover); display:flex; align-items:center; justify-content:center; margin:0 auto 15px;">
                    <i class="fas fa-lock" style="color:var(--text-muted); font-size:2rem;"></i>
                </div>
                <h3 style="margin-bottom:10px; font-size:1.1rem; color:var(--text-primary);">Davomat qulflangan</h3>
                <p style="font-size:0.85rem; margin-bottom:20px; color:var(--text-muted);">Bugun (${todayName}) uchun dars jadvali kiritilmagan.</p>
                <button onclick="forceUnlockTeacherPanel = true; openGroupModal('${groupId}')" style="padding:10px 24px; background:var(--text-primary); color:var(--bg-primary); border:none; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px;">
                    <i class="fas fa-unlock"></i> Qulfni ochish
                </button>
            </div>
        `;
        if (sendAllBtn) sendAllBtn.style.display = 'none';
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
        return;
    }

    // ⭐ DARS BOR BO'LSA YOKI QULF OCHILGAN BO'LSA (Asosiy qism)
    if (sendAllBtn) {
        sendAllBtn.style.display = 'inline-flex';
        sendAllBtn.onclick = () => sendGroupAll(group._id);
    }

    const students = group.students || [];

    if (students.length === 0) {
        bodyEl.innerHTML = `
            <div class="tp-modal-empty">
                <i class="fas fa-user-slash"></i>
                <p>Bu guruhda o'quvchilar yo'q</p>
            </div>
        `;
    } else {
        bodyEl.innerHTML = `
            <div class="tp-modal-section-title">
                <i class="fas fa-graduation-cap"></i> O'quvchilar (${students.length})
            </div>
            <div class="tp-modal-students">
                ${students.map(student => renderStudentRow(student, group)).join('')}
            </div>
        `;
    }

    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function closeGroupModal() {
    const modal = document.getElementById('groupModal');
    if (modal) modal.classList.remove('show');
    document.body.style.overflow = '';
    currentGroupId = null;
    forceUnlockTeacherPanel = false; // ⭐ Modal yopilganda qulf qayta yopiladi
}

// ═══════════════════════════════════════════════════════════
// O'QUVCHI QATORI
// ═══════════════════════════════════════════════════════════
function renderStudentRow(student, group) {
    const status = student.attendance || 'not_marked';

    const statusClass = {
        'present': 'present',
        'absent': 'absent',
        'absent_reason': 'reason',
        'not_marked': 'not-marked'
    }[status] || 'not-marked';

    const statusLabel = {
        'present': 'Keldi',
        'absent': 'Kelmadi',
        'absent_reason': 'Sababli',
        'not_marked': 'Belgilanmagan'
    }[status];

    const initial = (student.fullName || 'A').charAt(0).toUpperCase();
    const isFrozen = student.status === 'frozen' || student.status === 'inactive';

    return `
        <div class="tp-student-row" data-student-id="${student._id}" style="${isFrozen ? 'opacity:0.6;' : ''}">
            <div class="tp-student-avatar">
                ${student.avatar
                    ? `<img src="${student.avatar}" alt="${escapeHtml(student.fullName)}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" /><span style="display:none;">${initial}</span>`
                    : initial
                }
            </div>
            <div class="tp-student-info">
                <div class="tp-student-name">${escapeHtml(student.fullName)} ${isFrozen ? '<i class="fas fa-lock" style="font-size:0.7rem;color:#ff3b30;margin-left:4px;"></i>' : ''}</div>
                <div class="tp-student-status ${statusClass}">
                    <i class="fas fa-circle"></i> ${statusLabel}
                </div>
            </div>
            ${isFrozen ? `
                <div class="tp-student-frozen"><i class="fas fa-lock"></i> Muzlatilgan</div>
            ` : `
                <div class="tp-student-actions">
                    <button class="tp-action-btn present ${status === 'present' ? 'active' : ''}" onclick="event.stopPropagation(); markStudentAttendance('${student._id}', '${group._id}', 'present')" title="Keldi"><i class="fas fa-check"></i></button>
                    <button class="tp-action-btn reason ${status === 'absent_reason' ? 'active' : ''}" onclick="event.stopPropagation(); markStudentAttendance('${student._id}', '${group._id}', 'absent_reason')" title="Sababli"><i class="fas fa-exclamation-circle"></i></button>
                    <button class="tp-action-btn absent ${status === 'absent' ? 'active' : ''}" onclick="event.stopPropagation(); markStudentAttendance('${student._id}', '${group._id}', 'absent')" title="Kelmadi"><i class="fas fa-times"></i></button>
                </div>
            `}
        </div>
    `;
}

// ═══════════════════════════════════════════════════════════
// O'QUVCHIGA DAVOMAT BELGILASH
// ═══════════════════════════════════════════════════════════
async function markStudentAttendance(studentId, groupId, status) {
    if (status === 'absent_reason') {
        const reason = prompt('Sababni yozing:', '');
        if (reason === null) return;
        if (!reason.trim()) {
            showToast('Sabab yozilishi kerak!', 'error');
            return;
        }
        await submitStudentAttendance(studentId, groupId, status, reason.trim());
        return;
    }

    await submitStudentAttendance(studentId, groupId, status, '');
}

async function submitStudentAttendance(studentId, groupId, status, reason) {
    const today = getTodayDateStr();

    showLoading('Saqlanmoqda...');

    try {
        const response = await fetch(`${API_BASE}/api/teacher-panel/attendance`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${teacherToken}` },
            body: JSON.stringify({
                studentId: studentId,
                groupId: groupId,
                attendance: status,
                reason: reason || '',
                date: today
            })
        });

        const data = await response.json();

        hideLoading();

        if (data.success) {
            updateLocalStudentStatus(studentId, groupId, status, reason);
            renderGroups();
            updateStats();

            if (currentGroupId === groupId) {
                const modalOpen = document.getElementById('groupModal').classList.contains('show');
                if (modalOpen) openGroupModal(groupId);
            }

            if (data.data?.telegramSent) {
                showToast('Davomat saqlandi va o\'quvchiga xabar yuborildi!', 'success');
            } else {
                showToast('Davomat saqlandi!', 'success');
            }
        } else {
            showToast(data.message || 'Xatolik!', 'error');
        }

    } catch (error) {
        hideLoading();
        console.error('❌ Davomat xatosi:', error);
        showToast('Tarmoq xatosi!', 'error');
    }
}

function updateLocalStudentStatus(studentId, groupId, status, reason) {
    const group = groupsData.find(g => String(g._id) === String(groupId));
    if (!group) return;

    const student = (group.students || []).find(s => String(s._id) === String(studentId));
    if (!student) return;

    student.attendance = status;
    student.attendanceReason = reason || '';
}

// ═══════════════════════════════════════════════════════════
// O'Z DAVOMATINI BELGILASH
// ═══════════════════════════════════════════════════════════
async function markSelfAttendance(status) {
    if (status === 'absent_reason') {
        const reasonBox = document.getElementById('selfReasonBox');
        if (reasonBox) {
            reasonBox.style.display = 'flex';
            const input = document.getElementById('selfReasonInput');
            if (input) { input.value = ''; input.focus(); }
        }
        return;
    }

    await submitSelfAttendance(status, '');
}

async function saveSelfReason() {
    const input = document.getElementById('selfReasonInput');
    const reason = input ? input.value.trim() : '';

    if (!reason) {
        showToast('Sabab yozilishi kerak!', 'error');
        if (input) {
            input.style.borderColor = '#ff3b30';
            input.focus();
            setTimeout(() => { input.style.borderColor = ''; }, 2000);
        }
        return;
    }

    await submitSelfAttendance('absent_reason', reason);
}

async function submitSelfAttendance(status, reason) {
    const today = getTodayDateStr();

    showLoading('Saqlanmoqda...');

    try {
        const response = await fetch(`${API_BASE}/api/teacher-panel/self-attendance`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${teacherToken}` },
            body: JSON.stringify({ attendance: status, reason: reason || '', date: today })
        });

        const data = await response.json();

        hideLoading();

        if (data.success) {
            const reasonBox = document.getElementById('selfReasonBox');
            if (reasonBox) reasonBox.style.display = 'none';

            updateSelfAttendanceUI(status, reason);

            if (data.telegramSent) {
                showToast('Davomat saqlandi va sizga xabar yuborildi!', 'success');
            } else {
                showToast('Davomat saqlandi!', 'success');
            }
        } else {
            showToast(data.message || 'Xatolik!', 'error');
        }

    } catch (error) {
        hideLoading();
        console.error('❌ Self attendance xatosi:', error);
        showToast('Tarmoq xatosi!', 'error');
    }
}

function updateSelfAttendanceUI(status = null, reason = '') {
    const container = document.getElementById('selfAttendanceStatus');
    const dateEl = document.getElementById('selfAttendanceDate');
    if (!container) return;

    const today = getTodayDateStr();

    if (dateEl) dateEl.textContent = formatDateUz(today);

    if (!status) {
        container.innerHTML = `
            <div class="tp-self-status-icon not-marked"><i class="fas fa-question-circle"></i></div>
            <div class="tp-self-status-text">
                <div class="tp-self-status-label">Belgilanmagan</div>
                <div class="tp-self-status-sub">Bugun hali belgilanmagan</div>
            </div>
        `;
        return;
    }

    const statusData = {
        present: { icon: 'fa-check-circle', label: 'Keldim', sub: 'Bugun ishga keldingiz', class: 'present' },
        absent: { icon: 'fa-times-circle', label: 'Kelmadim', sub: 'Bugun kelmadingiz', class: 'absent' },
        absent_reason: { icon: 'fa-exclamation-circle', label: 'Sababli', sub: reason ? `Sabab: ${reason}` : 'Sababli yo\'q', class: 'reason' }
    };

    const sd = statusData[status] || statusData.present;

    container.innerHTML = `
        <div class="tp-self-status-icon ${sd.class}"><i class="fas ${sd.icon}"></i></div>
        <div class="tp-self-status-text">
            <div class="tp-self-status-label ${sd.class}">${sd.label}</div>
            <div class="tp-self-status-sub">${escapeHtml(sd.sub)}</div>
        </div>
    `;
}

// ═══════════════════════════════════════════════════════════
// GURUHGA BARCHASIGA YUBORISH
// ═══════════════════════════════════════════════════════════
async function sendGroupAll(groupId) {
    const group = groupsData.find(g => String(g._id) === String(groupId));
    if (!group) {
        showToast('Guruh topilmadi!', 'error');
        return;
    }

    const markedCount = (group.students || []).filter(s => s.attendance).length;

    if (markedCount === 0) {
        showToast('Avval davomat belgilang!', 'error');
        return;
    }

    showConfirm(
        `"${group.name}" guruhining bugungi davomat xabarini barcha o'quvchilarga yuborishni tasdiqlaysizmi?\n\n${markedCount} ta o'quvchiga xabar yuboriladi.`,
        async () => { await submitSendGroupAll(groupId); }
    );
}

async function submitSendGroupAll(groupId) {
    const today = getTodayDateStr();
    showLoading('Xabarlar yuborilmoqda...');

    try {
        const response = await fetch(`${API_BASE}/api/teacher-panel/groups/${groupId}/send-all`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${teacherToken}` },
            body: JSON.stringify({ date: today })
        });

        const data = await response.json();
        hideLoading();

        if (data.success) {
            showToast(data.message || 'Xabarlar yuborildi!', 'success');
        } else {
            showToast(data.message || 'Xatolik!', 'error');
        }

    } catch (error) {
        hideLoading();
        console.error('❌ Send all xatosi:', error);
        showToast('Tarmoq xatosi!', 'error');
    }
}

// ═══════════════════════════════════════════════════════════
// BARCHA GURUHLARGA YUBORISH
// ═══════════════════════════════════════════════════════════
async function sendAllGroups() {
    if (groupsData.length === 0) {
        showToast('Guruhlar yo\'q!', 'error');
        return;
    }

    let totalMarked = 0;
    groupsData.forEach(g => {
        totalMarked += (g.students || []).filter(s => s.attendance).length;
    });

    if (totalMarked === 0) {
        showToast('Avval davomat belgilang!', 'error');
        return;
    }

    showConfirm(
        `Barcha guruhingizdagi (${groupsData.length} ta) o'quvchilarga bugungi davomat xabarini yuborishni tasdiqlaysizmi?\n\n${totalMarked} ta o'quvchiga xabar yuboriladi.`,
        async () => { await submitSendAllGroups(); }
    );
}

async function submitSendAllGroups() {
    const today = getTodayDateStr();
    let totalSent = 0;
    let totalFailed = 0;
    let totalSkipped = 0;

    showLoading(`Yuborilmoqda: 0/${groupsData.length}...`);

    try {
        for (let i = 0; i < groupsData.length; i++) {
            const group = groupsData[i];
            const textEl = document.getElementById('loadingText');
            if (textEl) textEl.textContent = `Yuborilmoqda: ${i + 1}/${groupsData.length}...`;

            try {
                const response = await fetch(`${API_BASE}/api/teacher-panel/groups/${group._id}/send-all`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${teacherToken}` },
                    body: JSON.stringify({ date: today })
                });

                const data = await response.json();

                if (data.success) {
                    totalSent += (data.sent || 0);
                    totalFailed += (data.failed || 0);
                    totalSkipped += (data.skipped || 0);
                } else {
                    totalFailed++;
                }
            } catch (e) {
                totalFailed++;
            }

            await new Promise(r => setTimeout(r, 200));
        }

        hideLoading();
        showToast(`Yuborildi: ✅ ${totalSent}, ❌ ${totalFailed}, ⏭️ ${totalSkipped}`, totalFailed === 0 ? 'success' : 'info');

    } catch (error) {
        hideLoading();
        console.error('❌ Send all groups xatosi:', error);
        showToast('Tarmoq xatosi!', 'error');
    }
}

// ═══════════════════════════════════════════════════════════
// CONFIRM MODAL
// ═══════════════════════════════════════════════════════════
function showConfirm(message, callback) {
    const modal = document.getElementById('confirmModal');
    const msgEl = document.getElementById('confirmMessage');
    const okBtn = document.getElementById('confirmOkBtn');

    if (!modal) {
        if (confirm(message)) callback();
        return;
    }

    if (msgEl) msgEl.textContent = message;
    confirmCallback = callback;

    if (okBtn) {
        const newOkBtn = okBtn.cloneNode(true);
        okBtn.parentNode.replaceChild(newOkBtn, okBtn);
        newOkBtn.addEventListener('click', async () => {
            closeConfirmModal();
            if (confirmCallback) await confirmCallback();
        });
    }

    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function closeConfirmModal() {
    const modal = document.getElementById('confirmModal');
    if (modal) modal.classList.remove('show');
    if (!document.getElementById('groupModal')?.classList.contains('show')) {
        document.body.style.overflow = '';
    }
    confirmCallback = null;
}

// ═══════════════════════════════════════════════════════════
// MODAL OVERLAY CLICK & ESCAPE
// ═══════════════════════════════════════════════════════════
document.addEventListener('click', (e) => {
    const groupModal = document.getElementById('groupModal');
    const confirmModal = document.getElementById('confirmModal');

    if (groupModal && e.target === groupModal) closeGroupModal();
    if (confirmModal && e.target === confirmModal) closeConfirmModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const groupModal = document.getElementById('groupModal');
        const confirmModal = document.getElementById('confirmModal');

        if (confirmModal && confirmModal.classList.contains('show')) closeConfirmModal();
        else if (groupModal && groupModal.classList.contains('show')) closeGroupModal();
    }
});

// ═══════════════════════════════════════════════════════════
// GLOBAL EXPORTS
// ═══════════════════════════════════════════════════════════
window.openGroupModal = openGroupModal;
window.closeGroupModal = closeGroupModal;
window.markStudentAttendance = markStudentAttendance;
window.markSelfAttendance = markSelfAttendance;
window.saveSelfReason = saveSelfReason;
window.sendGroupAll = sendGroupAll;
window.sendAllGroups = sendAllGroups;
window.closeConfirmModal = closeConfirmModal;

console.log('✅ teacher-panel.js yuklandi (v3.1 — Dars jadvali bo\'yicha qulf tizimi)');
