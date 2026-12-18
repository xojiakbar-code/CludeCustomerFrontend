// ============================================================
// TEACHERS - ADMIN CUSTOMER (TO'LOV REJASI + QARZLAR + TAYMER + DOIRA CROPPER)
// ============================================================

let teachersData = [];
let subjectsList = [];
let debtOnlyFilter = false;
let isTeachersSyncing = false;
let teachersReloadQueued = false;
let lastAutoSyncedTargetsKey = '';

const TEACHER_DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;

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
    if (!amount && amount !== 0) return '0';
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return '0';
    return Math.round(num).toLocaleString('uz-UZ');
}

function formatPaymentTypeLabel(type) {
    if (typeof Utils !== 'undefined' && typeof Utils.formatPaymentTypeLabel === 'function') {
        return Utils.formatPaymentTypeLabel(type, 'teacher');
    }
    if (type === 'daily') return 'Kunlik oladi';
    if (type === 'monthly_advance') return 'Oylik oladi (oldindan / oy boshida)';
    return 'Oylik oladi (oy oxirida)';
}

function toTashkentInputValue(val) {
    if (typeof Utils !== 'undefined' && typeof Utils.toLocalDateTimeInputValue === 'function') {
        const res = Utils.toLocalDateTimeInputValue(val);
        if (res) return res;
    }
    if (!val) return '';
    const d = new Date(val);
    if (isNaN(d.getTime())) return '';
    const shifted = new Date(d.getTime() + TASHKENT_OFFSET_MS);
    const pad = (n) => String(n).padStart(2, '0');
    return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}T${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}:${pad(shifted.getUTCSeconds())}`;
}

function tashkentInputToIso(inputVal) {
    if (!inputVal) return '';
    if (typeof Utils !== 'undefined' && typeof Utils.tashkentInputToIso === 'function') {
        const iso = Utils.tashkentInputToIso(inputVal);
        if (iso) return iso;
    }
    const clean = String(inputVal).trim();
    const m = clean.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
    if (!m) {
        const parsed = new Date(clean);
        return isNaN(parsed.getTime()) ? '' : parsed.toISOString();
    }
    const year = parseInt(m[1], 10);
    const month = parseInt(m[2], 10) - 1;
    const day = parseInt(m[3], 10);
    const hour = parseInt(m[4], 10);
    const minute = parseInt(m[5], 10);
    const second = parseInt(m[6] || '0', 10);
    const utcMs = Date.UTC(year, month, day, hour, minute, second) - TASHKENT_OFFSET_MS;
    return new Date(utcMs).toISOString();
}

function getGenderBadge(gender) {
    if (gender === 'male') return '<span class="gender-badge male"><i class="fas fa-mars"></i> Erkak</span>';
    if (gender === 'female') return '<span class="gender-badge female"><i class="fas fa-venus"></i> Ayol</span>';
    return '-';
}

function normalizeTimeValue(timeStr, fallback = '09:00') {
    if (!timeStr) return fallback;
    const match = String(timeStr).trim().match(/^(\d{1,2}):(\d{1,2})/);
    if (!match) return fallback;
    const hh = String(Math.min(23, Math.max(0, parseInt(match[1], 10)))).padStart(2, '0');
    const mm = String(Math.min(59, Math.max(0, parseInt(match[2], 10)))).padStart(2, '0');
    return `${hh}:${mm}`;
}

function normalizeDayName(day) {
    const clean = String(day || '').trim().toLowerCase();
    return TEACHER_DAYS.find(d => d.toLowerCase() === clean) || '';
}

function normalizeTeacherLesson(lesson, fallbackSubject = '') {
    if (!lesson || typeof lesson !== 'object') return null;
    const day = normalizeDayName(lesson.day);
    if (!day) return null;
    return {
        day,
        startTime: normalizeTimeValue(lesson.startTime || lesson.starttime, '09:00'),
        endTime: normalizeTimeValue(lesson.endTime || lesson.endtime, '10:00'),
        subject: String(lesson.subject || lesson.subjectName || fallbackSubject || '').trim(),
        group: String(lesson.group || lesson.groupName || 'A').trim() || 'A'
    };
}

function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    const parts = String(timeStr).split(':');
    if (parts.length >= 2) return (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0);
    return 0;
}

function minutesToTime(totalMinutes) {
    if (totalMinutes <= 0) return '0:00';
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return hours + ':' + minutes.toString().padStart(2, '0');
}

function calculateTotalHours(lessons) {
    if (!lessons || lessons.length === 0) return '0:00';
    let totalMinutes = 0;
    lessons.forEach(lesson => {
        const st = lesson.startTime || lesson.starttime;
        const et = lesson.endTime || lesson.endtime;
        if (st && et) {
            const startMin = timeToMinutes(st);
            const endMin = timeToMinutes(et);
            if (endMin > startMin) totalMinutes += (endMin - startMin);
        }
    });
    return minutesToTime(totalMinutes);
}

function renderWorkingHours(lessons) {
    if (!lessons || !Array.isArray(lessons) || lessons.length === 0) {
        return '<span class="text-muted" style="font-size:0.7rem;">-</span>';
    }
    const totalHours = calculateTotalHours(lessons);
    return '<span style="font-size:0.85rem;font-weight:600;color:var(--color-purple);background:var(--bg-hover);padding:2px 10px;border-radius:12px;display:inline-block;">' + totalHours + '</span>';
}

function getInitials(name) {
    if (!name) return 'A';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.trim()[0].toUpperCase();
}

function getAvatarHtml(entity) {
    const fullName = escapeHtml(entity.fullName || '');
    const initial = escapeHtml((entity.fullName || 'A').charAt(0).toUpperCase());
    if (entity.avatar) {
        const safeUrl = escapeHtml(entity.avatar);
        if (entity.avatar.match(/\.(mp4|webm|mov|m4v)(\?|#|$)/i)) {
            return `<video src="${safeUrl}" autoplay loop muted playsinline class="list-avatar" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid var(--border-color);flex-shrink:0;"></video>`;
        }
        return `<img src="${safeUrl}" class="list-avatar" alt="${fullName}" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='inline-flex';" /><span class="list-avatar-initials" style="display:none;">${initial}</span>`;
    }
    return `<span class="list-avatar-initials">${initial}</span>`;
}

function previewAvatarFile(containerId, file) {
    const previewEl = document.getElementById(containerId);
    if (!previewEl) return;

    if (file.type.startsWith('video/')) {
        const url = URL.createObjectURL(file);
        previewEl.innerHTML = `<video src="${url}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;"></video>`;
    } else if (file.type === 'image/gif') {
        const url = URL.createObjectURL(file);
        previewEl.innerHTML = `<img src="${url}" style="width:100%;height:100%;object-fit:cover;">`;
    } else {
        const reader = new FileReader();
        reader.onload = (ev) => {
            previewEl.innerHTML = `<img src="${ev.target.result}" style="width:100%;height:100%;object-fit:cover;">`;
        };
        reader.readAsDataURL(file);
    }
}

function updateTeachersCornerBadge(totalCount) {
    const badge = document.getElementById('teachersDebtCornerBadge');
    const countEl = document.getElementById('teachersDebtCornerCount');
    if (!badge || !countEl) return;

    const count = Math.max(0, Number(totalCount) || 0);
    countEl.textContent = String(count);

    if (count > 0) {
        badge.classList.add('visible');
    } else {
        badge.classList.remove('visible');
        badge.classList.remove('active-filter');
        if (debtOnlyFilter) {
            debtOnlyFilter = false;
        }
    }
    badge.classList.toggle('active-filter', debtOnlyFilter && count > 0);
}

function updateTeacherSalarySummary(modal, mode) {
    const isEdit = mode === 'edit';
    const typeEl = modal.querySelector(isEdit ? '#editTeacherPaymentType' : '#teacherPaymentType');
    const salaryEl = modal.querySelector(isEdit ? '#editTeacherSalary' : '#teacherSalary');
    const labelEl = modal.querySelector(isEdit ? '#editTeacherSalaryLabel' : '#teacherSalaryLabel');
    const monthlyEl = modal.querySelector(isEdit ? '#editDisplayMonthlySalary' : '#displayMonthlySalary');
    const yearlyEl = modal.querySelector(isEdit ? '#editDisplayYearlySalary' : '#displayYearlySalary');
    const dailyEl = modal.querySelector(isEdit ? '#editDisplayDailySalary' : '#displayDailySalary');

    const pType = typeEl ? typeEl.value : 'monthly_end';
    const rawVal = parseFloat(salaryEl ? salaryEl.value : '0') || 0;

    if (pType === 'daily') {
        if (labelEl) labelEl.innerHTML = '<i class="fas fa-money-bill"></i> Kunlik maosh (so\'m)';
        if (monthlyEl) monthlyEl.textContent = formatMoney(rawVal * 30);
        if (yearlyEl) yearlyEl.textContent = formatMoney(rawVal * 365);
        if (dailyEl) dailyEl.textContent = formatMoney(rawVal);
    } else {
        if (labelEl) labelEl.innerHTML = '<i class="fas fa-money-bill"></i> Oylik maosh (so\'m)';
        if (monthlyEl) monthlyEl.textContent = formatMoney(rawVal);
        if (yearlyEl) yearlyEl.textContent = formatMoney(rawVal * 12);
        if (dailyEl) dailyEl.textContent = formatMoney(Math.round(rawVal / 30));
    }
}

// ⭐ Taymer tugagan bo'lsa, server qarz yozmagan bo'lsa ham "qarz" ko'rsatiladi
function withOverdueDebt(teacher) {
    const due = Date.parse(teacher.nextPaymentDate || '');
    const amount = Number(teacher.paymentAmount || teacher.salary) || 0;
    if ((teacher.status || 'active') === 'active' && amount > 0 && due <= Date.now()
        && !(Number(teacher.unpaidDebtCount) > 0)) {
        return { ...teacher, unpaidDebtCount: 1, unpaidDebtAmount: amount };
    }
    return teacher;
}

function refreshCornerBadge(serverTotal) {
    const summed = teachersData.reduce((sum, t) => sum + (Number(t.unpaidDebtCount) || 0), 0);
    updateTeachersCornerBadge(Math.max(Number(serverTotal) || 0, summed));
}

function getDueTargetsKey() {
    const dueIds = [];
    teachersData.forEach(t => {
        if ((t.status || 'active') !== 'active' || !t.nextPaymentDate) return;
        const ms = new Date(t.nextPaymentDate).getTime();
        if (!isNaN(ms) && ms <= Date.now()) {
            dueIds.push(`${t._id}:${t.nextPaymentDate}`);
        }
    });
    dueIds.sort();
    return dueIds.join('|');
}

function startTeachersCountdown() {
    if (typeof Utils === 'undefined' || typeof Utils.startCountdownLoop !== 'function') return;

    Utils.startCountdownLoop(async () => {
        if (isTeachersSyncing) return;
        const dueKey = getDueTargetsKey();
        if (!dueKey || dueKey === lastAutoSyncedTargetsKey) return;
        lastAutoSyncedTargetsKey = dueKey;
        // Avval ekranda darhol qarz ko'rsatamiz, keyin serverdan yangilaymiz
        teachersData = teachersData.map(withOverdueDebt);
        refreshCornerBadge(Number(document.getElementById('teachersDebtCornerCount')?.textContent));
        filterTeachers();
        await loadTeachers({ showToast: false, silent: true });
    });
}

// ═══════════════════════════════════════════════════════════
// SKELETON LOADING
// ═══════════════════════════════════════════════════════════
function injectTeacherSkeletonStyles() {
    if (document.getElementById('teacherSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'teacherSkeletonStyles';
    // teachers.html dagi boshlang'ich skeleton uslublari bilan bir xil:
    // real toolbar (ustma-ust, to'liq kenglik) va thead joyida qoladi,
    // skeleton faqat tbody ichida — shuning uchun layout shift bo'lmaydi.
    style.textContent = `
        .skeleton-box { background: var(--bg-hover, #2c2c2e); border-radius: 8px; position: relative; overflow: hidden; flex-shrink: 0; }
        .skeleton-box::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent); transform: translateX(-100%); animation: shimmerTeacher 1.5s infinite; }
        [data-theme="light"] .skeleton-box::after { background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent); }
        @keyframes shimmerTeacher { 100% { transform: translateX(100%); } }
        .skeleton-line { height: 12px; border-radius: 6px; }
        .skeleton-circle { border-radius: 50%; }
        .skeleton-row { pointer-events: none; }
        .skeleton-name { display: flex; align-items: center; gap: 10px; }
        .skeleton-amount { display: flex; flex-direction: column; gap: 8px; }
        .skeleton-actions { display: flex; gap: 6px; align-items: center; }
    `;
    document.head.appendChild(style);
}

function showTeacherSkeleton() {
    injectTeacherSkeletonStyles();
    const tbody = document.getElementById('teachersBody');
    if (!tbody) return;
    // 12 ustun = thead dagi 12 ustun; katak o'lchamlari real qatorniki
    // (avatar 36px, amount 2 qator, amallar 3x32x28).
    const row = `
        <tr class="skeleton-row" aria-hidden="true">
            <td><div class="skeleton-box skeleton-line" style="width:14px;"></div></td>
            <td><div class="skeleton-name"><div class="skeleton-box skeleton-circle" style="width:36px;height:36px;"></div><div class="skeleton-box skeleton-line" style="width:128px;height:14px;"></div></div></td>
            <td><div class="skeleton-box skeleton-line" style="width:140px;"></div></td>
            <td><div class="skeleton-box skeleton-line" style="width:104px;"></div></td>
            <td><div class="skeleton-box skeleton-line" style="width:80px;"></div></td>
            <td><div class="skeleton-box" style="width:54px;height:24px;border-radius:12px;"></div></td>
            <td><div class="skeleton-box" style="width:72px;height:24px;border-radius:12px;"></div></td>
            <td><div class="skeleton-amount"><div class="skeleton-box skeleton-line" style="width:104px;height:16px;"></div><div class="skeleton-box skeleton-line" style="width:76px;height:14px;"></div></div></td>
            <td><div class="skeleton-box" style="width:104px;height:26px;border-radius:8px;"></div></td>
            <td><div class="skeleton-box" style="width:84px;height:24px;border-radius:12px;"></div></td>
            <td><div class="skeleton-box" style="width:72px;height:26px;border-radius:20px;"></div></td>
            <td><div class="skeleton-actions"><div class="skeleton-box" style="width:32px;height:28px;"></div><div class="skeleton-box" style="width:32px;height:28px;"></div><div class="skeleton-box" style="width:32px;height:28px;"></div></div></td>
        </tr>`;
    tbody.innerHTML = row.repeat(4);
}

function hideTeacherSkeleton() {
    // Skeleton qatorlarini renderTeachers/filterTeachers darhol almashtiradi
    // (barcha chaqiruv joylarida sinxron), shuning uchun alohida tozalash
    // kerak emas — tozalasak jadval bir lahza bo'shab qolardi.
}

// ═══════════════════════════════════════════════════════════
// GLASSMORPHISM TOAST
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
// DOIRA SHAKLIDA RASM KESISH MODALI (CROPPER)
// ═══════════════════════════════════════════════════════════
function openImageCropper(file, callback) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const cropperModal = document.createElement('div');
        cropperModal.className = 'modal show';
        cropperModal.style.zIndex = '99999';
        cropperModal.innerHTML = `
            <div class="modal-content teacher-modal-content" style="max-width: 500px;">
                <div class="modal-header">
                    <h3><i class="fas fa-crop-alt"></i> Rasmni moslashtirish</h3>
                    <button type="button" class="modal-close" id="closeCropper" title="Yopish" aria-label="Yopish">×</button>
                </div>

                <div class="modal-body">
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 12px;">
                        Rasmni sudrab yoki pastdagi slayder orqali kattalashtirib, <b>doira ichidagi</b> qismini tanlang.
                    </p>

                    <div style="background: #000; border-radius: 8px; overflow: hidden; margin-bottom: 16px; height: 320px; display: flex; align-items: center; justify-content: center;">
                        <img id="imageToCrop" src="${e.target.result}" style="max-width: 100%; max-height: 100%; display: block;" />
                    </div>

                    <div style="display: flex; align-items: center; gap: 12px; padding: 0 10px;">
                        <i class="fas fa-search-minus" style="color: var(--text-muted);"></i>
                        <input type="range" id="zoomSlider" min="0.1" max="3" step="0.01" value="1"
                               style="flex: 1; accent-color: var(--text-primary); cursor: pointer;" />
                        <i class="fas fa-search-plus" style="color: var(--text-muted);"></i>
                    </div>
                </div>

                <div class="modal-footer">
                    <button type="button" class="btn-secondary" id="cancelCrop" style="width: auto; padding: 8px 20px;">Bekor qilish</button>
                    <button type="button" class="btn-primary" id="saveCrop" style="width: auto; padding: 8px 20px;"><i class="fas fa-check"></i> Tasdiqlash</button>
                </div>
            </div>
        `;
        document.body.appendChild(cropperModal);

        const image = cropperModal.querySelector('#imageToCrop');

        const cropper = new Cropper(image, {
            aspectRatio: 1,
            viewMode: 1,
            dragMode: 'move',
            autoCropArea: 0.8,
            restore: false,
            guides: false,
            center: false,
            highlight: false,
            cropBoxMovable: false,
            cropBoxResizable: false,
            toggleDragModeOnDblclick: false,
            background: false,
            ready() {
                const zoomSlider = cropperModal.querySelector('#zoomSlider');
                if (zoomSlider) zoomSlider.value = cropper.imageData.ratio;
            },
            zoom(event) {
                const zoomSlider = cropperModal.querySelector('#zoomSlider');
                if (zoomSlider) zoomSlider.value = event.detail.ratio;
            }
        });

        const zoomSlider = cropperModal.querySelector('#zoomSlider');
        zoomSlider.addEventListener('input', (ev) => {
            cropper.zoomTo(parseFloat(ev.target.value));
        });

        const closeModal = () => {
            cropper.destroy();
            cropperModal.remove();
        };

        cropperModal.querySelector('#closeCropper').addEventListener('click', closeModal);
        cropperModal.querySelector('#cancelCrop').addEventListener('click', closeModal);
        cropperModal.addEventListener('click', (ev) => {
            if (ev.target === cropperModal) closeModal();
        });

        cropperModal.querySelector('#saveCrop').addEventListener('click', () => {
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
        const userNameEl = document.getElementById('userName');
        const userInitialEl = document.getElementById('userInitial');
        if (userNameEl) userNameEl.textContent = user.fullName || 'Admin';
        if (userInitialEl) userInitialEl.textContent = Auth.getUserInitial();
    }

    document.addEventListener('keydown', function(e) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            const searchInput = document.getElementById('searchInput');
            if (searchInput) { searchInput.focus(); searchInput.select(); }
        }
        if (e.key === 'Escape') {
            const modals = document.querySelectorAll('.modal.show');
            if (modals.length > 0) {
                modals[modals.length - 1].remove();
                return;
            }
            const searchInput = document.getElementById('searchInput');
            if (searchInput && document.activeElement === searchInput) searchInput.blur();
        }
    });

    initThemeToggle();
    showTeacherSkeleton();

    await loadSubjects();
    await loadTeachers();
    setupListeners();
});

function initThemeToggle() {
    if (window.Theme) {
        if (typeof Theme.bindButtons === 'function') Theme.bindButtons();
        if (typeof Theme.updateToggleIcons === 'function') Theme.updateToggleIcons();
        return;
    }

    const headerToggle = document.getElementById('themeToggleHeader');
    const html = document.documentElement;

    function updateIcons(theme) {
        if (!headerToggle) return;
        const moon = headerToggle.querySelector('.moon-icon');
        const sun = headerToggle.querySelector('.sun-icon');
        if (theme === 'dark') {
            if (moon) moon.style.display = 'none';
            if (sun) sun.style.display = 'block';
        } else {
            if (moon) moon.style.display = 'block';
            if (sun) sun.style.display = 'none';
        }
    }

    const savedTheme = localStorage.getItem('theme') || 'dark';
    html.setAttribute('data-theme', savedTheme);
    updateIcons(savedTheme);

    if (headerToggle) {
        headerToggle.addEventListener('click', function() {
            const current = html.getAttribute('data-theme');
            const newTheme = current === 'dark' ? 'light' : 'dark';
            html.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
            updateIcons(newTheme);
        });
    }
}

async function loadSubjects() {
    try {
        const data = await API.getSubjects();
        subjectsList = data.success ? (data.data || []) : [];
    } catch (error) {
        console.error('❌ Fanlarni yuklash xatosi:', error);
        subjectsList = [];
    }
}

async function loadTeachers(options = {}) {
    const { showToast = true, silent = false } = options;
    if (isTeachersSyncing) {
        // Yuklash davom etayotganda (masalan, qo'shishdan keyin) so'rov
        // yo'qolmasin: tugagach yana bir marta yangilaymiz, aks holda
        // eski ro'yxat ekranda qolib ketadi.
        teachersReloadQueued = true;
        return;
    }
    isTeachersSyncing = true;

    try {
        const data = await API.getTeachers();
        if (data.success) {
            teachersData = data.data || [];

            const CONCURRENT_LIMIT = 10;
            for (let i = 0; i < teachersData.length; i += CONCURRENT_LIMIT) {
                const batch = teachersData.slice(i, i + CONCURRENT_LIMIT);
                await Promise.all(batch.map(async (teacher) => {
                    try {
                        const lessonsRes = await API.getTeacherLessons({ teacherId: teacher._id });
                        if (lessonsRes.success && Array.isArray(lessonsRes.data)) {
                            teacher.lessons = lessonsRes.data;
                        } else if (!Array.isArray(teacher.lessons)) {
                            teacher.lessons = [];
                        }
                    } catch (err) {
                        if (!Array.isArray(teacher.lessons)) teacher.lessons = [];
                    }
                }));
            }

            if (data.debtSyncError) console.warn('Qarz hisoblash xatosi:', data.debtSyncError);
            teachersData = teachersData.map(withOverdueDebt);
            refreshCornerBadge(data.totalUnpaidDebtCount);

            if (!silent) hideTeacherSkeleton();
            filterTeachers();
            startTeachersCountdown();

            if (showToast && !silent) {
                setTimeout(() => showGlassToast('O\'qituvchilar yuklandi'), 300);
            }
        } else {
            if (!silent) {
                hideTeacherSkeleton();
                renderTeachers([]);
                showError(data.message || 'Ma\'lumotlarni yuklashda xatolik!');
            }
            updateTeachersCornerBadge(0);
        }
    } catch (error) {
        console.error('❌ O\'qituvchilarni yuklash xatosi:', error);
        if (!silent) {
            hideTeacherSkeleton();
            showError('Tarmoq xatosi!');
            renderTeachers([]);
        }
    } finally {
        isTeachersSyncing = false;
        if (teachersReloadQueued) {
            teachersReloadQueued = false;
            await loadTeachers({ showToast: false });
        }
    }
}

function renderTeachers(teachers) {
    const tbody = document.getElementById('teachersBody');
    if (!tbody) return;
    if (!teachers || teachers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="12" class="text-center text-muted">Ma\'lumot yo\'q</td></tr>';
        return;
    }

    tbody.innerHTML = teachers.map((teacher, index) => {
        const amount = Number(teacher.paymentAmount ?? teacher.salary ?? 0) || 0;
        const pType = teacher.paymentType || 'monthly_end';
        const typeLabel = formatPaymentTypeLabel(pType);
        const debtCount = Number(teacher.unpaidDebtCount) || 0;
        const debtAmount = Number(teacher.unpaidDebtAmount) || 0;
        const nextIso = teacher.nextPaymentDate || '';
        const teacherStatus = teacher.status || 'active';
        const safeId = escapeHtml(teacher._id);

        const debtHtml = debtCount > 0
            ? `<span class="row-debt-badge" title="${debtCount} ta to'lanmagan qarz (${formatMoney(debtAmount)} so'm)"><i class="fas fa-exclamation-circle"></i> ${debtCount} ta (${formatMoney(debtAmount)})</span>`
            : '<span class="row-debt-clear"><i class="fas fa-check-circle"></i> Yo\'q</span>';

        const initialTimer = (typeof Utils !== 'undefined' && typeof Utils.formatCountdown === 'function')
            ? Utils.formatCountdown(nextIso, teacherStatus, 'compact')
            : { text: '...', paused: false, due: false };

        const timerClasses = [
            'live-countdown-pill',
            initialTimer.paused ? 'paused' : '',
            initialTimer.due ? 'due' : ''
        ].filter(Boolean).join(' ');

        return `
            <tr>
                <td>${index + 1}</td>
                <td>
                    <div class="teacher-name-cell">
                        ${getAvatarHtml(teacher)}
                        <a href="teacher-profile.html?id=${safeId}" style="color:inherit;text-decoration:none;">
                            <strong>${escapeHtml(teacher.fullName || '-')}</strong>
                        </a>
                    </div>
                </td>
                <td class="teacher-email-cell" title="${escapeHtml(teacher.email || '')}">${teacher.email ? `<a class="teacher-email-link" href="mailto:${escapeHtml(teacher.email)}">${escapeHtml(teacher.email)}</a>` : '-'}</td>
                <td>${escapeHtml(teacher.phone || '-')}</td>
                <td>${escapeHtml(teacher.subject || '-')}</td>
                <td>${getGenderBadge(teacher.gender)}</td>
                <td>${renderWorkingHours(teacher.lessons || [])}</td>
                <td>
                    <div class="teacher-amount-cell">
                        <strong>${formatMoney(amount)} so'm</strong>
                        <span class="payment-type-badge">${escapeHtml(typeLabel)}</span>
                    </div>
                </td>
                <td>
                    <span class="${timerClasses}"
                          data-countdown-target="${escapeHtml(nextIso)}"
                          data-countdown-status="${escapeHtml(teacherStatus)}"
                          data-countdown-mode="compact">${escapeHtml(initialTimer.text)}</span>
                </td>
                <td>${debtHtml}</td>
                <td><span class="status-badge ${Utils.getStatusClass(teacher.status)}">${Utils.formatStatus(teacher.status)}</span></td>
                <td>
                    <div class="actions-container">
                        <button class="btn-view" onclick="viewTeacher('${safeId}')" title="Ko'rish">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-secondary" onclick="editTeacher('${safeId}')" title="Tahrirlash">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-danger" onclick="deleteTeacher('${safeId}')" title="O'chirish">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function viewTeacher(id) {
    window.location.href = 'teacher-profile.html?id=' + encodeURIComponent(id);
}

// ═══════════════════════════════════════════════════════════
// DARS JADVALI
// ═══════════════════════════════════════════════════════════
function getActiveTeacherSubject() {
    const editEl = document.getElementById('editTeacherSubject');
    if (editEl && editEl.value) return editEl.value;
    const addEl = document.getElementById('teacherSubject');
    if (addEl && addEl.value) return addEl.value;
    return '';
}

function buildSubjectOptionsHtml(selectedVal) {
    const rawTarget = String(selectedVal || '').trim();
    const targetLower = rawTarget.toLowerCase();
    let matched = false;
    let html = '<option value="">Fan tanlang...</option>';

    if (subjectsList && subjectsList.length > 0) {
        subjectsList.forEach(subject => {
            const val = String(subject.name || subject._id || subject.id || '').trim();
            const label = String(subject.name || subject.title || 'Noma\'lum fan');
            const isMatch = rawTarget !== '' && (
                val.toLowerCase() === targetLower ||
                String(subject.name || '').trim().toLowerCase() === targetLower ||
                String(subject._id || subject.id || '').trim().toLowerCase() === targetLower ||
                label.trim().toLowerCase() === targetLower
            );
            if (isMatch) matched = true;
            html += `<option value="${escapeHtml(val)}" ${isMatch ? 'selected' : ''}>${escapeHtml(label)}</option>`;
        });
    }

    if (rawTarget !== '' && !matched) {
        html += `<option value="${escapeHtml(rawTarget)}" selected>${escapeHtml(rawTarget)}</option>`;
    }

    return html;
}

function createDayBlock(day, existingLessons = [], fallbackSubject = '') {
    const dayId = day.replace(/\s/g, '');
    const normalizedLessons = (existingLessons || [])
        .map(l => normalizeTeacherLesson(l, fallbackSubject))
        .filter(Boolean);

    const isChecked = normalizedLessons.length > 0;
    const lessonsHtml = isChecked
        ? normalizedLessons.map((l, i) => createLessonRow(day, l, i, fallbackSubject)).join('')
        : '';

    const dayTotal = calculateTotalHours(normalizedLessons);
    const infoText = isChecked ? `${normalizedLessons.length} dars • ${dayTotal}` : '';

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

function createLessonRow(day, lessonData = null, index = 0, fallbackSubject = '') {
    const startVal = lessonData ? normalizeTimeValue(lessonData.startTime || lessonData.starttime, '09:00') : '09:00';
    const endVal = lessonData ? normalizeTimeValue(lessonData.endTime || lessonData.endtime, '10:00') : '10:00';
    const subjVal = lessonData
        ? (lessonData.subject || fallbackSubject || getActiveTeacherSubject())
        : (fallbackSubject || getActiveTeacherSubject());
    const grpVal = lessonData ? (lessonData.group || 'A') : 'A';
    const dayId = day.replace(/\s/g, '');

    return `
        <div class="lesson-row" data-day="${day}">
            <div class="lesson-time">
                <input type="time"
                       class="lesson-start"
                       value="${escapeHtml(startVal)}"
                       onchange="updateDayInfoLabel('${dayId}')" />
                <span class="time-sep">—</span>
                <input type="time"
                       class="lesson-end"
                       value="${escapeHtml(endVal)}"
                       onchange="updateDayInfoLabel('${dayId}')" />
            </div>
            <select class="lesson-subject">
                ${buildSubjectOptionsHtml(subjVal)}
            </select>
            <input type="text"
                   class="lesson-group"
                   placeholder="Guruh"
                   value="${escapeHtml(grpVal)}" />
            <button type="button"
                    class="lesson-remove"
                    onclick="removeLessonRow(this, '${day}')"
                    title="Darsni o'chirish">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
}

function updateDayInfoLabel(dayId) {
    const lessonsDiv = document.getElementById('lessons_' + dayId);
    const infoEl = document.getElementById('dayinfo_' + dayId);
    if (!lessonsDiv || !infoEl) return;

    const rows = lessonsDiv.querySelectorAll('.lesson-row');
    if (rows.length === 0) {
        infoEl.textContent = '';
        infoEl.style.display = 'none';
        return;
    }

    const dayBlock = lessonsDiv.closest('.day-block');
    const lessons = collectLessonsFromBlock(dayBlock);
    const total = calculateTotalHours(lessons);
    infoEl.textContent = `${rows.length} dars • ${total}`;
    infoEl.style.display = '';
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

function collectLessonsFromBlock(block) {
    const lessons = [];
    if (!block) return lessons;
    const checkbox = block.querySelector('.day-check');
    const day = checkbox ? checkbox.dataset.day : '';
    const fallbackSubj = getActiveTeacherSubject();

    block.querySelectorAll('.lesson-row').forEach(row => {
        const start = normalizeTimeValue(row.querySelector('.lesson-start')?.value, '');
        const end = normalizeTimeValue(row.querySelector('.lesson-end')?.value, '');
        const subjectSelect = row.querySelector('.lesson-subject');
        const subj = (subjectSelect && subjectSelect.value ? subjectSelect.value : fallbackSubj).trim();
        const grp = (row.querySelector('.lesson-group')?.value || 'A').trim() || 'A';
        if (day && start && end) {
            lessons.push({ day, startTime: start, endTime: end, subject: subj, group: grp });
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
            const day = checkbox.dataset.day;
            lessonsDiv.insertAdjacentHTML('beforeend', createLessonRow(day, null, 0, getActiveTeacherSubject()));
        }
    } else {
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

    lessonsDiv.insertAdjacentHTML(
        'beforeend',
        createLessonRow(day, null, lessonsDiv.querySelectorAll('.lesson-row').length, getActiveTeacherSubject())
    );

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

function collectLessons(scopeEl, fallbackSubject = '') {
    const root = scopeEl || document;
    const lessons = [];
    const defaultSubject = (fallbackSubject || getActiveTeacherSubject() || '').trim();

    root.querySelectorAll('.day-block').forEach(block => {
        const checkbox = block.querySelector('.day-check');
        if (!checkbox || !checkbox.checked) return;
        const day = checkbox.dataset.day;

        block.querySelectorAll('.lesson-row').forEach(row => {
            const start = normalizeTimeValue(row.querySelector('.lesson-start')?.value, '');
            const end = normalizeTimeValue(row.querySelector('.lesson-end')?.value, '');
            const subjectSelect = row.querySelector('.lesson-subject');
            const subj = (subjectSelect && subjectSelect.value ? subjectSelect.value : defaultSubject).trim();
            const grp = (row.querySelector('.lesson-group')?.value || 'A').trim() || 'A';

            if (day && start && end) {
                lessons.push({ day, startTime: start, endTime: end, subject: subj, group: grp });
            }
        });
    });
    return lessons;
}

async function syncTeacherLessons(teacherId, lessons) {
    const normalized = (lessons || [])
        .map(l => normalizeTeacherLesson(l))
        .filter(Boolean);

    try {
        const batchRes = await API.put('/api/teacherlessons', { teacherId, lessons: normalized });
        if (batchRes && batchRes.success) {
            return { success: true, failedCount: 0 };
        }
        if (batchRes && batchRes.status && batchRes.status !== 404 && batchRes.status !== 405) {
            return { success: false, failedCount: normalized.length, message: batchRes.message };
        }
    } catch (e) {
    }

    await API.deleteTeacherLessonsByTeacher(teacherId).catch(() => ({ success: false }));

    let failedCount = 0;
    for (const lesson of normalized) {
        try {
            const r = await API.createTeacherLesson({
                teacherId,
                day: lesson.day,
                startTime: lesson.startTime,
                endTime: lesson.endTime,
                subject: lesson.subject,
                group: lesson.group
            });
            if (!r || !r.success) failedCount++;
        } catch (err) {
            failedCount++;
        }
    }
    return { success: failedCount === 0, failedCount };
}

function togglePassword(inputId, button) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const icon = button.querySelector('i');
    if (input.type === 'password') { input.type = 'text'; icon.className = 'fas fa-eye-slash'; }
    else { input.type = 'password'; icon.className = 'fas fa-eye'; }
}


// ═══════════════════════════════════════════════════════════
// O'QITUVCHILAR DAVOMAT BOTI (qo'shish formasidagi bo'lim)
// Backend: /api/settings/teacher-bot — Davomat sahifasidagi
// karta bilan bitta sozlama. Saqlangan token/parol ********
// + readonly, ko'z/qalam Render uslubida.
// ═══════════════════════════════════════════════════════════
function teacherBotSectionHtml() {
    return `
                    <div class="staff-bot-card" id="addTeacherBotCard" style="margin-top:16px;">
                        <div class="staff-bot-head">
                            <h3><i class="fab fa-telegram"></i> O'qituvchilar davomat boti</h3>
                            <span class="staff-bot-badge" id="addTeacherBotBadge">Yuklanmoqda...</span>
                        </div>
                        <p class="staff-bot-desc">O'qituvchilar davomati shu bot orqali yuboriladi. Bot kanalda/guruhda admin bo'lishi kerak. Kirish paroli qo'yilsa, o'qituvchi botga /start bosib telefon raqamini yuborgach parolni ham kiritadi.</p>
                        <div class="staff-bot-grid">
                            <div class="staff-bot-field">
                                <label for="addTeacherBotToken"><i class="fab fa-telegram"></i> Bot token</label>
                                <div class="staff-bot-input-wrap has-actions">
                                    <input type="password" id="addTeacherBotToken" placeholder="123456789:ABCdef..." autocomplete="off" />
                                    <span class="staff-bot-field-actions">
                                        <button type="button" class="staff-bot-icon-btn" id="addTeacherBotTokenEye" title="Ko'rish" style="display:none;"><i class="fas fa-eye"></i></button>
                                        <button type="button" class="staff-bot-icon-btn" id="addTeacherBotTokenEdit" title="Tahrirlash" style="display:none;"><i class="fas fa-pen"></i></button>
                                    </span>
                                </div>
                            </div>
                            <div class="staff-bot-field">
                                <label for="addTeacherBotChatType"><i class="fas fa-comments"></i> Kanal / Guruh</label>
                                <div class="staff-bot-input-wrap has-actions">
                                    <select id="addTeacherBotChatType">
                                        <option value="channel">Kanal</option>
                                        <option value="group">Guruh</option>
                                    </select>
                                    <span class="staff-bot-field-actions">
                                        <button type="button" class="staff-bot-icon-btn" id="addTeacherBotChatTypeEdit" title="Tahrirlash" style="display:none;"><i class="fas fa-pen"></i></button>
                                    </span>
                                </div>
                            </div>
                            <div class="staff-bot-field">
                                <label for="addTeacherBotChannelId"><i class="fas fa-hashtag"></i> Kanal / Guruh ID</label>
                                <div class="staff-bot-input-wrap has-actions">
                                    <input type="text" id="addTeacherBotChannelId" placeholder="-1001234567890 yoki @kanal_nomi" autocomplete="off" />
                                    <span class="staff-bot-field-actions">
                                        <button type="button" class="staff-bot-icon-btn" id="addTeacherBotChannelIdEdit" title="Tahrirlash" style="display:none;"><i class="fas fa-pen"></i></button>
                                    </span>
                                </div>
                            </div>
                            <div class="staff-bot-field">
                                <label for="addTeacherBotPassword"><i class="fas fa-lock"></i> Kirish paroli <span class="staff-bot-optional">(ixtiyoriy)</span></label>
                                <div class="staff-bot-input-wrap has-actions">
                                    <input type="password" id="addTeacherBotPassword" placeholder="Parol qo'yilmasa bo'sh qoldiring" autocomplete="new-password" />
                                    <span class="staff-bot-field-actions">
                                        <button type="button" class="staff-bot-icon-btn" id="addTeacherBotPasswordEye" title="Ko'rish" style="display:none;"><i class="fas fa-eye"></i></button>
                                        <button type="button" class="staff-bot-icon-btn" id="addTeacherBotPasswordEdit" title="Tahrirlash" style="display:none;"><i class="fas fa-pen"></i></button>
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div class="staff-bot-actions">
                            <button type="button" class="staff-bot-btn secondary" id="addTeacherBotVerifyBtn">
                                <i class="fas fa-check-circle"></i> Tekshirish
                            </button>
                            <button type="button" class="staff-bot-btn primary" id="addTeacherBotSaveBtn">
                                <i class="fas fa-link"></i> Saqlash / Ulash
                            </button>
                            <button type="button" class="staff-bot-btn danger" id="addTeacherBotDeleteBtn" style="display:none;">
                                <i class="fas fa-unlink"></i> Uzish
                            </button>
                        </div>
                        <p class="staff-bot-status" id="addTeacherBotStatus" style="display:none;"></p>
                    </div>`;
}

function initTeacherBotSection(modal) {
    const $ = (id) => modal.querySelector('#' + id);
    const els = {
        badge: $('addTeacherBotBadge'), token: $('addTeacherBotToken'),
        chatType: $('addTeacherBotChatType'), channelId: $('addTeacherBotChannelId'),
        password: $('addTeacherBotPassword'), verifyBtn: $('addTeacherBotVerifyBtn'),
        saveBtn: $('addTeacherBotSaveBtn'), deleteBtn: $('addTeacherBotDeleteBtn'),
        status: $('addTeacherBotStatus'), tokenEye: $('addTeacherBotTokenEye'),
        tokenEdit: $('addTeacherBotTokenEdit'), chatTypeEdit: $('addTeacherBotChatTypeEdit'),
        channelIdEdit: $('addTeacherBotChannelIdEdit'), passwordEye: $('addTeacherBotPasswordEye'),
        passwordEdit: $('addTeacherBotPasswordEdit')
    };
    if (!els.badge) return;
    const STARS = '********';
    const state = {
        settings: {},
        editing: { token: false, chatType: false, channelId: false, password: false },
        revealed: { token: false, password: false }
    };

    function setStatus(text, kind) {
        if (!text) { els.status.style.display = 'none'; els.status.textContent = ''; return; }
        els.status.style.display = '';
        els.status.className = 'staff-bot-status' + (kind ? ' ' + kind : '');
        els.status.textContent = text;
    }

    function applySettings(s) {
        s = s || {};
        state.settings = s;
        state.editing = { token: false, chatType: false, channelId: false, password: false };
        state.revealed = { token: false, password: false };
        const connected = !!s.botTokenSet;
        els.badge.textContent = connected ? 'Ulangan' + (s.botUsername ? ' @' + s.botUsername : '') : 'Sozlanmagan';
        els.badge.classList.toggle('connected', connected);

        els.token.type = 'password';
        els.token.value = connected ? STARS : '';
        els.token.placeholder = '123456789:ABCdef...';
        els.token.readOnly = connected;
        els.tokenEye.style.display = connected ? '' : 'none';
        els.tokenEye.innerHTML = '<i class="fas fa-eye"></i>'; els.tokenEye.classList.remove('active');
        els.tokenEdit.style.display = connected ? '' : 'none'; els.tokenEdit.classList.remove('active');

        els.chatType.value = s.channelType === 'group' ? 'group' : 'channel';
        els.chatType.disabled = connected;
        els.chatTypeEdit.style.display = connected ? '' : 'none'; els.chatTypeEdit.classList.remove('active');

        els.channelId.value = s.channelId || '';
        els.channelId.readOnly = connected;
        els.channelIdEdit.style.display = connected ? '' : 'none'; els.channelIdEdit.classList.remove('active');

        els.password.type = 'password';
        els.password.value = s.botPasswordSet ? STARS : '';
        els.password.placeholder = 'Parol qo\'yilmasa bo\'sh qoldiring';
        els.password.readOnly = !!s.botPasswordSet;
        els.passwordEye.style.display = s.botPasswordSet ? '' : 'none';
        els.passwordEye.innerHTML = '<i class="fas fa-eye"></i>'; els.passwordEye.classList.remove('active');
        els.passwordEdit.style.display = s.botPasswordSet ? '' : 'none'; els.passwordEdit.classList.remove('active');

        els.deleteBtn.style.display = connected ? '' : 'none';
    }

    async function loadSettings() {
        try {
            const res = await API.get('/api/settings/teacher-bot', {}, false);
            applySettings(res && res.success ? res.settings : {});
        } catch (e) { applySettings({}); }
    }

    function toggleEdit(field) {
        const map = {
            token: { input: els.token, btn: els.tokenEdit, placeholder: 'Yangi bot token kiriting' },
            chatType: { input: els.chatType, btn: els.chatTypeEdit },
            channelId: { input: els.channelId, btn: els.channelIdEdit, placeholder: '-1001234567890 yoki @kanal_nomi' },
            password: { input: els.password, btn: els.passwordEdit, placeholder: 'Yangi kirish paroli (ixtiyoriy)' }
        };
        const m = map[field];
        if (!m) return;
        if (state.editing[field]) { applySettings(state.settings); return; }
        state.editing[field] = true;
        m.btn.classList.add('active');
        if (field === 'chatType') {
            m.input.disabled = false;
        } else {
            m.input.readOnly = false;
            if (field === 'token' || field === 'password') {
                m.input.value = '';
                m.input.type = 'password';
                state.revealed[field] = false;
                const eye = field === 'token' ? els.tokenEye : els.passwordEye;
                eye.innerHTML = '<i class="fas fa-eye"></i>'; eye.classList.remove('active');
            }
            if (m.placeholder) m.input.placeholder = m.placeholder;
        }
        m.input.focus();
        if (m.input.select) m.input.select();
    }

    async function toggleReveal(field) {
        const input = field === 'token' ? els.token : els.password;
        const eye = field === 'token' ? els.tokenEye : els.passwordEye;
        if (state.editing[field]) {
            const show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            eye.innerHTML = show ? '<i class="fas fa-eye-slash"></i>' : '<i class="fas fa-eye"></i>';
            eye.classList.toggle('active', show);
            return;
        }
        if (state.revealed[field]) {
            state.revealed[field] = false;
            input.value = STARS;
            input.type = 'password';
            eye.innerHTML = '<i class="fas fa-eye"></i>'; eye.classList.remove('active');
            return;
        }
        eye.disabled = true;
        try {
            const res = await API.post('/api/settings/teacher-bot/reveal', {
                field: field === 'token' ? 'botToken' : 'botPassword'
            });
            if (res && res.success && res.value) {
                state.revealed[field] = true;
                input.value = res.value;
                input.type = 'text';
                eye.innerHTML = '<i class="fas fa-eye-slash"></i>'; eye.classList.add('active');
            } else {
                setStatus('❌ ' + ((res && res.message) || 'Ko\'rsatib bo\'lmadi'), 'err');
            }
        } catch (e) {
            setStatus('❌ Tarmoq xatosi: ' + (e.message || e), 'err');
        } finally { eye.disabled = false; }
    }

    function payload() {
        return {
            botToken: state.editing.token || !state.settings.botTokenSet ? els.token.value.trim() : STARS,
            channelType: els.chatType.value,
            channelId: els.channelId.value.trim(),
            botPassword: state.editing.password || !state.settings.botPasswordSet ? els.password.value.trim() : STARS
        };
    }

    async function withBusy(fn) {
        [els.verifyBtn, els.saveBtn, els.deleteBtn].forEach(b => { b.disabled = true; });
        try { await fn(); } finally {
            [els.verifyBtn, els.saveBtn, els.deleteBtn].forEach(b => { b.disabled = false; });
        }
    }

    loadSettings();
    els.tokenEye.addEventListener('click', () => toggleReveal('token'));
    els.passwordEye.addEventListener('click', () => toggleReveal('password'));
    els.tokenEdit.addEventListener('click', () => toggleEdit('token'));
    els.chatTypeEdit.addEventListener('click', () => toggleEdit('chatType'));
    els.channelIdEdit.addEventListener('click', () => toggleEdit('channelId'));
    els.passwordEdit.addEventListener('click', () => toggleEdit('password'));

    els.verifyBtn.addEventListener('click', () => withBusy(async () => {
        setStatus('Tekshirilmoqda...');
        try {
            const res = await API.post('/api/settings/teacher-bot/verify', payload());
            if (res && res.success) {
                setStatus(res.message, 'ok');
                if (res.channelType) els.chatType.value = res.channelType;
            } else {
                setStatus('❌ ' + ((res && res.message) || 'Tekshirib bo\'lmadi'), 'err');
            }
        } catch (e) { setStatus('❌ Tarmoq xatosi: ' + (e.message || e), 'err'); }
    }));

    els.saveBtn.addEventListener('click', () => withBusy(async () => {
        setStatus('Saqlanmoqda...');
        try {
            const res = await API.put('/api/settings/teacher-bot', payload());
            if (res && res.success) {
                const s = res.settings || {};
                setStatus('✅ Bot ulandi' + (s.botUsername ? ': @' + s.botUsername : '') +
                    (s.channelTitle ? ' — ' + s.channelTitle : '') +
                    '. O\'qituvchilar davomati endi shu bot orqali yuboriladi.', 'ok');
                await loadSettings();
            } else {
                setStatus('❌ ' + ((res && res.message) || 'Saqlab bo\'lmadi'), 'err');
            }
        } catch (e) { setStatus('❌ Tarmoq xatosi: ' + (e.message || e), 'err'); }
    }));

    els.deleteBtn.addEventListener('click', async () => {
        if (typeof appConfirm === 'function') {
            if (!(await appConfirm('O\'qituvchilar davomat botini uzasizmi? Bot qayta ulanmaguncha o\'qituvchilar davomati Telegramga yuborilmaydi.'))) return;
        }
        await withBusy(async () => {
            try {
                const res = await API.delete('/api/settings/teacher-bot');
                if (res && res.success) {
                    setStatus('Bot uzildi. O\'qituvchilar davomati Telegramga yuborilmaydi.', 'ok');
                    applySettings({});
                } else {
                    setStatus('❌ ' + ((res && res.message) || 'Uzib bo\'lmadi'), 'err');
                }
            } catch (e) { setStatus('❌ Tarmoq xatosi: ' + (e.message || e), 'err'); }
        });
    });
}

// ═══════════════════════════════════════════════════════════
// O'QITUVCHI QO'SHISH MODALI
// ═══════════════════════════════════════════════════════════
function showAddTeacherModal() {
    let selectedAvatarFile = null;
    const defaultStartVal = toTashkentInputValue(new Date().toISOString());

    const modal = document.createElement('div');
    modal.className = 'modal show';
    modal.innerHTML = `
        <div class="modal-content teacher-modal-content" style="max-width:720px;">
            <div class="modal-header">
                <h3><i class="fas fa-user-plus"></i> O'qituvchi qo'shish</h3>
                <button type="button" class="modal-close" onclick="this.closest('.modal').remove()" title="Yopish" aria-label="Yopish">×</button>
            </div>

            <form id="addTeacherForm" class="teacher-modal-form">
                <div class="modal-body">
                    <div style="display:flex; align-items:center; gap:20px; margin-bottom:20px; padding:16px; background:var(--bg-hover); border-radius:12px; border:1px dashed var(--border-color);">
                        <div id="addTeacherAvatarPreview" style="width:80px; height:80px; border-radius:50%; background:var(--btn-primary-bg); display:flex; align-items:center; justify-content:center; font-size:2rem; font-weight:bold; color:var(--btn-primary-color); overflow:hidden; flex-shrink:0; border:2px solid var(--border-color);">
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

                    <div class="teacher-form-grid">
                        <div class="form-group">
                            <label>F.I.SH *</label>
                            <input type="text" id="teacherName" placeholder="F.I.SH" required
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);" />
                        </div>
                        <div class="form-group">
                            <label>Email *</label>
                            <input type="email" id="teacherEmail" placeholder="email@example.com" required
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);" />
                        </div>
                    </div>
                    <div class="teacher-form-grid">
                        <div class="form-group">
                            <label>Parol *</label>
                            <div style="position:relative;">
                                <input type="password" id="teacherPassword" placeholder="••••••" required
                                       style="width:100%;padding:8px 36px 8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                                <button type="button" onclick="togglePassword('teacherPassword',this)"
                                        style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:var(--text-muted);">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Telefon</label>
                            <input type="text" id="teacherPhone" placeholder="+998 90 123 45 67"
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);" />
                        </div>
                    </div>
                    <div class="teacher-form-grid">
                        <div class="form-group">
                            <label>Fan</label>
                            <select id="teacherSubject"
                                    style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);">
                                ${buildSubjectOptionsHtml('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Tug'ilgan sana</label>
                            <input type="date" id="teacherBirthDate"
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);" />
                        </div>
                    </div>

                    <div class="form-group">
                        <label><i class="fas fa-venus-mars"></i> Jinsi</label>
                        <div class="gender-wrapper">
                            <label class="gender-option active">
                                <input type="radio" name="teacherGender" value="male" checked /> Erkak
                            </label>
                            <label class="gender-option">
                                <input type="radio" name="teacherGender" value="female" /> Ayol
                            </label>
                        </div>
                    </div>

                    <div class="payment-schedule-card">
                        <div class="payment-schedule-title">
                            <i class="fas fa-clock"></i> To'lov sozlamalari
                        </div>
                        <div class="teacher-form-grid">
                            <div class="form-group">
                                <label>To'lov turi</label>
                                <select id="teacherPaymentType"
                                        style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);">
                                    <option value="monthly_end">Oylik oladi (oy oxirida)</option>
                                    <option value="monthly_advance">Oylik oladi (oldindan / oy boshida)</option>
                                    <option value="daily">Kunlik oladi</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label id="teacherSalaryLabel"><i class="fas fa-money-bill"></i> Oylik maosh (so'm)</label>
                                <input type="number" id="teacherSalary" placeholder="0" min="0"
                                       style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);" />
                            </div>
                        </div>
                        <div class="form-group" style="margin-bottom:0;">
                            <label>Qachondan ishga tushsin? (Toshkent vaqti)</label>
                            <input type="datetime-local" step="1" id="teacherPaymentStartDate" value="${escapeHtml(defaultStartVal)}"
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);" />
                        </div>
                    </div>

                    <div class="form-group" style="background:var(--bg-hover);padding:12px;border-radius:8px;margin-bottom:16px;">
                        <div style="display:flex;justify-content:space-between;font-size:0.9rem;padding:4px 0;">
                            <span>Oylik maosh:</span>
                            <span id="displayMonthlySalary" style="font-weight:600;">0</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;font-size:0.9rem;padding:4px 0;">
                            <span>Yillik maosh:</span>
                            <span id="displayYearlySalary" style="font-weight:600;">0</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;font-size:0.9rem;padding:4px 0;border-top:1px solid var(--border-color);padding-top:8px;margin-top:4px;">
                            <span>Kunlik maosh:</span>
                            <span id="displayDailySalary" style="font-weight:600;">0</span>
                        </div>
                    </div>

                    <div class="form-group">
                        <label><i class="fas fa-info-circle"></i> Ta'rif</label>
                        <textarea id="teacherDescription" placeholder="O'qituvchi haqida qo'shimcha ma'lumot..."
                                  style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);min-height:80px;resize:vertical;font-family:inherit;"></textarea>
                    </div>

                    <div class="form-group">
                        <label style="display:flex;align-items:center;gap:6px;margin-bottom:8px;">
                            <i class="fas fa-calendar-alt"></i> Dars jadvali <span style="color:#e74c3c;">*</span> <span style="font-weight:400;font-size:0.8rem;opacity:0.75;">(kamida bitta dars majburiy)</span>
                        </label>
                        <div id="dayBlocksContainer">
                            ${TEACHER_DAYS.map(day => createDayBlock(day, [])).join('')}
                        </div>
                    </div>

                    ${teacherBotSectionHtml()}

                    <div class="form-group" style="margin-bottom:0;">
                        <label>Holati</label>
                        <select id="teacherStatus"
                                style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);">
                            <option value="active">Faol</option>
                            <option value="inactive">Faol emas</option>
                            <option value="blocked">Bloklangan</option>
                        </select>
                    </div>
                </div>

                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()"
                            style="width:auto;padding:8px 20px;font-size:0.85rem;">Bekor qilish</button>
                    <button type="submit" class="btn-primary"
                            style="width:auto;padding:8px 20px;font-size:0.85rem;"><i class="fas fa-save"></i> Saqlash</button>
                </div>
            </form>
        </div>
    `;
    document.body.appendChild(modal);

    initTeacherBotSection(modal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
    });

    modal.querySelector('#btnCameraAvatarAdd').addEventListener('click', () => {
        if (typeof AvatarUpload === 'undefined') {
            showError('Rasm yuklash moduli topilmadi!');
            return;
        }
        AvatarUpload.openForNew('teacher', (file) => {
            if (typeof AvatarMedia !== 'undefined') {
                AvatarMedia.processFile(file, 'addTeacherAvatarPreview', (processedFile) => {
                    selectedAvatarFile = processedFile;
                });
            } else {
                openImageCropper(file, (croppedFile) => {
                    selectedAvatarFile = croppedFile;
                    previewAvatarFile('addTeacherAvatarPreview', croppedFile);
                });
            }
        });
    });

    modal.querySelector('#btnUploadAvatarAdd').addEventListener('click', () => {
        if (typeof AvatarUpload === 'undefined') {
            showError('Rasm yuklash moduli topilmadi!');
            return;
        }
        AvatarUpload.openFilePicker((file) => {
            if (file.type.startsWith('video/') || file.type === 'image/gif') {
                selectedAvatarFile = file;
                previewAvatarFile('addTeacherAvatarPreview', file);
            } else {
                openImageCropper(file, (croppedFile) => {
                    selectedAvatarFile = croppedFile;
                    previewAvatarFile('addTeacherAvatarPreview', croppedFile);
                });
            }
        });
    });

    modal.querySelectorAll('.gender-option').forEach(function(option) {
        option.addEventListener('click', function() {
            modal.querySelectorAll('.gender-option').forEach(o => o.classList.remove('active'));
            this.classList.add('active');
            const radio = this.querySelector('input[type="radio"]');
            if (radio) radio.checked = true;
        });
    });

    const paymentTypeEl = modal.querySelector('#teacherPaymentType');
    const salaryInput = modal.querySelector('#teacherSalary');
    paymentTypeEl.addEventListener('change', () => updateTeacherSalarySummary(modal, 'add'));
    salaryInput.addEventListener('input', () => updateTeacherSalarySummary(modal, 'add'));
    updateTeacherSalarySummary(modal, 'add');

    modal.querySelector('#addTeacherForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const fullName = modal.querySelector('#teacherName').value.trim();
        const email = modal.querySelector('#teacherEmail').value.trim();
        const password = modal.querySelector('#teacherPassword').value;
        const phone = modal.querySelector('#teacherPhone').value.trim();
        const subject = modal.querySelector('#teacherSubject').value.trim();
        const birthDate = modal.querySelector('#teacherBirthDate').value;
        const paymentType = modal.querySelector('#teacherPaymentType').value;
        const salary = parseFloat(modal.querySelector('#teacherSalary').value) || 0;
        const startInputVal = modal.querySelector('#teacherPaymentStartDate').value;
        const paymentStartDate = startInputVal ? tashkentInputToIso(startInputVal) : new Date().toISOString();
        const status = modal.querySelector('#teacherStatus').value;
        const gender = modal.querySelector('input[name="teacherGender"]:checked')?.value || 'male';
        const description = modal.querySelector('#teacherDescription').value.trim();

        if (!fullName || !email || !password) {
            showError('F.I.SH, Email va Parol majburiy!');
            return;
        }
        if (password.length < 6) {
            showError('Parol kamida 6 ta belgi bo\'lishi kerak!');
            return;
        }

        const lessons = collectLessons(modal, subject);
        if (lessons.length === 0) {
            showError('Hech bo\'lmaganda bitta dars qo\'shing!');
            return;
        }

        const submitBtn = e.target.querySelector('[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';

        try {
            const totalHours = calculateTotalHours(lessons);

            const teacherData = await API.createTeacher({
                fullName, email, password, phone, subject,
                birthDate,
                salary,
                paymentType,
                paymentAmount: salary,
                paymentStartDate,
                status, gender, description,
                workingHours: totalHours,
                lessons
            });

            if (teacherData.success) {
                const teacherId = teacherData.data._id;

                if (selectedAvatarFile) {
                    await API.uploadAvatar('teacher', teacherId, selectedAvatarFile);
                }

                const syncRes = await syncTeacherLessons(teacherId, lessons);
                modal.remove();

                if (!syncRes.success) {
                    showError('O\'qituvchi qo\'shildi, lekin ' + syncRes.failedCount + ' ta dars saqlanmadi.');
                } else {
                    showSuccess('O\'qituvchi qo\'shildi! ' + lessons.length + ' ta dars, jami ' + totalHours + ' soat.');
                }
                await loadTeachers({ showToast: false });
            } else {
                showError(teacherData.message || 'Xatolik yuz berdi!');
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
            }
        } catch (error) {
            console.error('❌ Teacher yaratish xatosi:', error);
            showError('Tarmoq xatosi!');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
        }
    });
}

// ═══════════════════════════════════════════════════════════
// O'QITUVCHINI TAHRIRLASH MODALI
// ═══════════════════════════════════════════════════════════
async function editTeacher(id) {
    const teacher = teachersData.find(t => String(t._id) === String(id));
    if (!teacher) { showError('O\'qituvchi topilmadi!'); return; }

    let existingLessons = [];
    try {
        const lessonsRes = await API.getTeacherLessons({ teacherId: id });
        if (lessonsRes.success && Array.isArray(lessonsRes.data)) {
            existingLessons = lessonsRes.data;
        }
    } catch (error) {
        console.error('Darslarni yuklash xatosi:', error);
    }

    if ((!existingLessons || existingLessons.length === 0) && Array.isArray(teacher.lessons) && teacher.lessons.length > 0) {
        existingLessons = teacher.lessons;
    }

    const lessonsByDay = {};
    TEACHER_DAYS.forEach(d => { lessonsByDay[d] = []; });
    (existingLessons || []).forEach(l => {
        const norm = normalizeTeacherLesson(l, teacher.subject || '');
        if (norm && lessonsByDay[norm.day]) {
            lessonsByDay[norm.day].push(norm);
        }
    });

    const salary = Number(teacher.paymentAmount ?? teacher.salary ?? 0) || 0;
    const pType = teacher.paymentType || 'monthly_end';
    const birthDateVal = teacher.birthDate ? String(teacher.birthDate).slice(0, 10) : '';
    const initialStartRaw = teacher.paymentStartDate || teacher.createdAt || new Date().toISOString();
    const initialStartVal = toTashkentInputValue(initialStartRaw);

    let selectedAvatarFile = null;
    let removeAvatarFlag = false;
    let currentAvatarUrl = teacher.avatar || null;

    const modal = document.createElement('div');
    modal.className = 'modal show';
    modal.innerHTML = `
        <div class="modal-content teacher-modal-content" style="max-width:720px;">
            <div class="modal-header">
                <h3><i class="fas fa-user-edit"></i> O'qituvchini tahrirlash</h3>
                <button type="button" class="modal-close" onclick="this.closest('.modal').remove()" title="Yopish" aria-label="Yopish">×</button>
            </div>

            <form id="editTeacherForm" class="teacher-modal-form">
                <div class="modal-body">
                    <div style="display:flex; align-items:center; gap:20px; margin-bottom:20px; padding:16px; background:var(--bg-hover); border-radius:12px; border:1px dashed var(--border-color);">
                        <div id="editTeacherAvatarPreview" style="width:80px; height:80px; border-radius:50%; background:var(--btn-primary-bg); display:flex; align-items:center; justify-content:center; font-size:2rem; font-weight:bold; color:var(--btn-primary-color); overflow:hidden; flex-shrink:0; border:2px solid var(--border-color);">
                            ${currentAvatarUrl ? (
                                currentAvatarUrl.match(/\.(mp4|webm|mov|m4v)(\?|#|$)/i)
                                ? `<video src="${escapeHtml(currentAvatarUrl)}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;"></video>`
                                : `<img src="${escapeHtml(currentAvatarUrl)}" style="width:100%;height:100%;object-fit:cover;">`
                            ) : escapeHtml(getInitials(teacher.fullName))}
                        </div>
                        <div style="display:flex; flex-direction:column; gap:8px;">
                            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                <button type="button" id="btnCameraAvatar" class="btn-secondary" style="padding:6px 12px; font-size:0.8rem; width:auto;">
                                    <i class="fas fa-camera"></i> Kamera
                                </button>
                                <button type="button" id="btnUploadAvatar" class="btn-secondary" style="padding:6px 12px; font-size:0.8rem; width:auto;">
                                    <i class="fas fa-upload"></i> Galareya
                                </button>
                                <button type="button" id="btnRemoveAvatar" class="btn-danger" style="padding:6px 12px; font-size:0.8rem; width:auto; display:${currentAvatarUrl ? 'inline-flex' : 'none'};">
                                    <i class="fas fa-trash"></i> O'chirish
                                </button>
                            </div>
                            <span style="font-size:0.75rem; color:var(--text-muted);">Rasm, GIF, Video (20 sek) • 5 MB gacha</span>
                        </div>
                    </div>

                    <div class="teacher-form-grid">
                        <div class="form-group">
                            <label>F.I.SH *</label>
                            <input type="text" id="editTeacherName" value="${escapeHtml(teacher.fullName || '')}" required
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);" />
                        </div>
                        <div class="form-group">
                            <label>Email *</label>
                            <input type="email" id="editTeacherEmail" value="${escapeHtml(teacher.email || '')}" required
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);" />
                        </div>
                    </div>
                    <div class="teacher-form-grid">
                        <div class="form-group">
                            <label>Telefon</label>
                            <input type="text" id="editTeacherPhone" value="${escapeHtml(teacher.phone || '')}"
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);" />
                        </div>
                        <div class="form-group">
                            <label>Fan</label>
                            <select id="editTeacherSubject"
                                    style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);">
                                ${buildSubjectOptionsHtml(teacher.subject || '')}
                            </select>
                        </div>
                    </div>
                    <div class="form-group">
                        <label>Tug'ilgan sana</label>
                        <input type="date" id="editTeacherBirthDate" value="${escapeHtml(birthDateVal)}"
                               style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);" />
                    </div>

                    <div class="form-group">
                        <label><i class="fas fa-venus-mars"></i> Jinsi</label>
                        <div class="gender-wrapper">
                            <label class="gender-option ${teacher.gender === 'male' ? 'active' : ''}">
                                <input type="radio" name="editTeacherGender" value="male" ${teacher.gender === 'male' ? 'checked' : ''} /> Erkak
                            </label>
                            <label class="gender-option ${teacher.gender === 'female' ? 'active' : ''}">
                                <input type="radio" name="editTeacherGender" value="female" ${teacher.gender === 'female' ? 'checked' : ''} /> Ayol
                            </label>
                        </div>
                    </div>

                    <div class="payment-schedule-card">
                        <div class="payment-schedule-title">
                            <i class="fas fa-clock"></i> To'lov sozlamalari
                        </div>
                        <div class="teacher-form-grid">
                            <div class="form-group">
                                <label>To'lov turi</label>
                                <select id="editTeacherPaymentType"
                                        style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);">
                                    <option value="monthly_end" ${pType === 'monthly_end' ? 'selected' : ''}>Oylik oladi (oy oxirida)</option>
                                    <option value="monthly_advance" ${pType === 'monthly_advance' ? 'selected' : ''}>Oylik oladi (oldindan / oy boshida)</option>
                                    <option value="daily" ${pType === 'daily' ? 'selected' : ''}>Kunlik oladi</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label id="editTeacherSalaryLabel"><i class="fas fa-money-bill"></i> Oylik maosh (so'm)</label>
                                <input type="number" id="editTeacherSalary" placeholder="0" value="${salary > 0 ? escapeHtml(String(salary)) : ''}" min="0"
                                       style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);" />
                            </div>
                        </div>
                        <div class="form-group" style="margin-bottom:0;">
                            <label>Qachondan ishga tushsin? (Toshkent vaqti)</label>
                            <input type="datetime-local" step="1" id="editTeacherPaymentStartDate" value="${escapeHtml(initialStartVal)}"
                                   style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);" />
                        </div>
                    </div>

                    <div class="form-group" style="background:var(--bg-hover);padding:12px;border-radius:8px;margin-bottom:16px;">
                        <div style="display:flex;justify-content:space-between;font-size:0.9rem;padding:4px 0;">
                            <span>Oylik maosh:</span>
                            <span id="editDisplayMonthlySalary" style="font-weight:600;">0</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;font-size:0.9rem;padding:4px 0;">
                            <span>Yillik maosh:</span>
                            <span id="editDisplayYearlySalary" style="font-weight:600;">0</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;font-size:0.9rem;padding:4px 0;border-top:1px solid var(--border-color);padding-top:8px;margin-top:4px;">
                            <span>Kunlik maosh:</span>
                            <span id="editDisplayDailySalary" style="font-weight:600;">0</span>
                        </div>
                    </div>

                    <div class="form-group">
                        <label>Ta'rif</label>
                        <textarea id="editTeacherDescription" placeholder="O'qituvchi haqida qo'shimcha ma'lumot..."
                                  style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);min-height:80px;resize:vertical;font-family:inherit;">${escapeHtml(teacher.description || '')}</textarea>
                    </div>

                    <div class="form-group">
                        <label>Yangi parol (ixtiyoriy)</label>
                        <div style="position:relative;">
                            <input type="password" id="editTeacherPassword" placeholder="Yangi parol kiriting..."
                                   style="width:100%;padding:8px 36px 8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);box-sizing:border-box;" />
                            <button type="button" onclick="togglePassword('editTeacherPassword',this)"
                                    style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:var(--text-muted);">
                                <i class="fas fa-eye"></i>
                            </button>
                        </div>
                        <small style="font-size:0.7rem;color:var(--text-muted);">Bo'sh qoldirilsa eski parol saqlanadi</small>
                    </div>

                    <div class="form-group">
                        <label>Holati</label>
                        <select id="editTeacherStatus"
                                style="width:100%;padding:8px 12px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);color:var(--text-primary);">
                            <option value="active" ${teacher.status === 'active' ? 'selected' : ''}>Faol</option>
                            <option value="inactive" ${teacher.status === 'inactive' ? 'selected' : ''}>Faol emas</option>
                            <option value="blocked" ${teacher.status === 'blocked' ? 'selected' : ''}>Bloklangan</option>
                        </select>
                    </div>

                    <div class="form-group" style="margin-bottom:0;">
                        <label style="display:flex;align-items:center;gap:6px;margin-bottom:8px;">
                            <i class="fas fa-calendar-alt"></i> Dars jadvali <span style="color:#e74c3c;">*</span> <span style="font-weight:400;font-size:0.8rem;opacity:0.75;">(kamida bitta dars majburiy)</span>
                        </label>
                        <div id="dayBlocksContainer">
                            ${TEACHER_DAYS.map(day => createDayBlock(day, lessonsByDay[day] || [], teacher.subject || '')).join('')}
                        </div>
                    </div>
                </div>

                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()"
                            style="width:auto;padding:8px 20px;font-size:0.85rem;">Bekor qilish</button>
                    <button type="submit" class="btn-primary"
                            style="width:auto;padding:8px 20px;font-size:0.85rem;"><i class="fas fa-save"></i> Yangilash</button>
                </div>
            </form>
        </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
    });

    function updateAvatarPreview(url, initial) {
        const previewEl = modal.querySelector('#editTeacherAvatarPreview');
        const removeBtn = modal.querySelector('#btnRemoveAvatar');
        if (url) {
            if (url.match(/\.(mp4|webm|mov|m4v)(\?|#|$)/i)) {
                previewEl.innerHTML = `<video src="${escapeHtml(url)}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;"></video>`;
            } else {
                previewEl.innerHTML = `<img src="${escapeHtml(url)}" style="width:100%;height:100%;object-fit:cover;">`;
            }
            if (removeBtn) removeBtn.style.display = 'inline-flex';
        } else {
            previewEl.innerHTML = escapeHtml(initial);
            if (removeBtn) removeBtn.style.display = 'none';
        }
    }

    modal.querySelector('#btnCameraAvatar').addEventListener('click', () => {
        if (typeof AvatarUpload === 'undefined') {
            showError('Rasm yuklash moduli topilmadi!');
            return;
        }
        AvatarUpload.openForNew('teacher', (file) => {
            openImageCropper(file, (croppedFile) => {
                selectedAvatarFile = croppedFile;
                removeAvatarFlag = false;
                previewAvatarFile('editTeacherAvatarPreview', croppedFile);
                modal.querySelector('#btnRemoveAvatar').style.display = 'inline-flex';
            });
        });
    });

    modal.querySelector('#btnUploadAvatar').addEventListener('click', () => {
        if (typeof AvatarUpload === 'undefined') {
            showError('Rasm yuklash moduli topilmadi!');
            return;
        }
        AvatarUpload.openFilePicker((file) => {
            if (file.type.startsWith('video/') || file.type === 'image/gif') {
                selectedAvatarFile = file;
                removeAvatarFlag = false;
                previewAvatarFile('editTeacherAvatarPreview', file);
                modal.querySelector('#btnRemoveAvatar').style.display = 'inline-flex';
            } else {
                openImageCropper(file, (croppedFile) => {
                    selectedAvatarFile = croppedFile;
                    removeAvatarFlag = false;
                    previewAvatarFile('editTeacherAvatarPreview', croppedFile);
                    modal.querySelector('#btnRemoveAvatar').style.display = 'inline-flex';
                });
            }
        });
    });

    modal.querySelector('#btnRemoveAvatar').addEventListener('click', () => {
        selectedAvatarFile = null;
        removeAvatarFlag = true;
        currentAvatarUrl = null;
        updateAvatarPreview(null, getInitials(teacher.fullName));
    });

    modal.querySelectorAll('.gender-option').forEach(function(option) {
        option.addEventListener('click', function() {
            modal.querySelectorAll('.gender-option').forEach(o => o.classList.remove('active'));
            this.classList.add('active');
            const radio = this.querySelector('input[type="radio"]');
            if (radio) radio.checked = true;
        });
    });

    const editPaymentTypeEl = modal.querySelector('#editTeacherPaymentType');
    const editSalaryInput = modal.querySelector('#editTeacherSalary');
    editPaymentTypeEl.addEventListener('change', () => updateTeacherSalarySummary(modal, 'edit'));
    editSalaryInput.addEventListener('input', () => updateTeacherSalarySummary(modal, 'edit'));
    updateTeacherSalarySummary(modal, 'edit');

    modal.querySelector('#editTeacherForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const fullName = modal.querySelector('#editTeacherName').value.trim();
        const email = modal.querySelector('#editTeacherEmail').value.trim();
        const phone = modal.querySelector('#editTeacherPhone').value.trim();
        const subject = modal.querySelector('#editTeacherSubject').value.trim();
        const birthDate = modal.querySelector('#editTeacherBirthDate').value;
        const paymentType = modal.querySelector('#editTeacherPaymentType').value;
        const salary = parseFloat(modal.querySelector('#editTeacherSalary').value) || 0;
        const startInputVal = modal.querySelector('#editTeacherPaymentStartDate').value;
        const status = modal.querySelector('#editTeacherStatus').value;
        const newPassword = modal.querySelector('#editTeacherPassword')?.value?.trim() || '';
        const gender = modal.querySelector('input[name="editTeacherGender"]:checked')?.value || teacher.gender || 'male';
        const description = modal.querySelector('#editTeacherDescription').value.trim();

        if (!fullName || !email) { showError('F.I.SH va Email majburiy!'); return; }

        if (newPassword && newPassword.length < 6) {
            showError('Yangi parol kamida 6 ta belgi bo\'lishi kerak!');
            return;
        }

        const lessons = collectLessons(modal, subject || teacher.subject || '');
        if (lessons.length === 0) {
            showError('Hech bo\'lmaganda bitta dars qo\'shing!');
            return;
        }

        const submitBtn = e.target.querySelector('[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Yangilanmoqda...';

        try {
            const totalHours = calculateTotalHours(lessons);

            const updateData = {
                fullName, email, phone, subject, birthDate,
                salary,
                paymentType,
                paymentAmount: salary,
                status,
                gender, description, workingHours: totalHours,
                lessons
            };

            if (startInputVal && (!teacher.paymentStartDate || startInputVal !== initialStartVal)) {
                updateData.paymentStartDate = tashkentInputToIso(startInputVal);
            }

            if (newPassword && newPassword.length >= 6) {
                updateData.password = newPassword;
            }

            const teacherData = await API.updateTeacher(id, updateData);

            if (teacherData.success) {
                if (selectedAvatarFile) {
                    await API.uploadAvatar('teacher', id, selectedAvatarFile);
                } else if (removeAvatarFlag) {
                    await API.deleteAvatar('teacher', id);
                }

                const syncRes = await syncTeacherLessons(id, lessons);
                modal.remove();

                if (!syncRes.success) {
                    showError(syncRes.failedCount + ' ta dars saqlanmadi!');
                } else {
                    showSuccess('O\'qituvchi yangilandi! ' + lessons.length + ' ta dars.');
                }
                await loadTeachers({ showToast: false });
            } else {
                showError(teacherData.message || 'Xatolik yuz berdi!');
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-save"></i> Yangilash';
            }
        } catch (error) {
            console.error('❌ Teacher yangilash xatosi:', error);
            showError('Tarmoq xatosi!');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-save"></i> Yangilash';
        }
    });
}

async function deleteTeacher(id) {
    if (!(await appConfirm('Haqiqatan ham bu o\'qituvchini o\'chirmoqchimisiz?'))) return;
    try {
        const data = await API.deleteTeacher(id);
        if (data.success) {
            showSuccess('O\'qituvchi o\'chirildi!');
            await loadTeachers({ showToast: false });
        } else {
            showError(data.message || 'Xatolik yuz berdi!');
        }
    } catch (error) {
        console.error('❌ Teacher o\'chirish xatosi:', error);
        showError('Tarmoq xatosi!');
    }
}

function filterTeachers() {
    const search = (document.getElementById('searchInput')?.value || '').toLowerCase();
    const status = document.getElementById('statusFilter')?.value || 'all';
    let filtered = teachersData;
    if (search) {
        filtered = filtered.filter(t =>
            (t.fullName || '').toLowerCase().includes(search) ||
            (t.email || '').toLowerCase().includes(search) ||
            (t.phone || '').toLowerCase().includes(search) ||
            (t.subject || '').toLowerCase().includes(search)
        );
    }
    if (status !== 'all') filtered = filtered.filter(t => t.status === status);
    if (debtOnlyFilter) filtered = filtered.filter(t => (Number(t.unpaidDebtCount) || 0) > 0);
    renderTeachers(filtered);
}

function setupListeners() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.addEventListener('input', filterTeachers);

    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) statusFilter.addEventListener('change', filterTeachers);

    const cornerBadge = document.getElementById('teachersDebtCornerBadge');
    if (cornerBadge) {
        cornerBadge.addEventListener('click', () => {
            debtOnlyFilter = !debtOnlyFilter;
            cornerBadge.classList.toggle('active-filter', debtOnlyFilter);
            filterTeachers();
            showGlassToast(debtOnlyFilter ? 'Qarzdor o\'qituvchilar ko\'rsatildi' : 'Barcha o\'qituvchilar ko\'rsatildi');
            const tableEl = document.querySelector('.table-container');
            if (tableEl) tableEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }

    const addBtn = document.getElementById('addTeacherBtn');
    if (addBtn) {
        const newBtn = addBtn.cloneNode(true);
        addBtn.parentNode.replaceChild(newBtn, addBtn);
        newBtn.addEventListener('click', showAddTeacherModal);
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
    div.style.cssText = 'position:fixed;top:20px;right:20px;z-index:100001;padding:14px 18px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;color:#dc2626;max-width:400px;box-shadow:0 10px 40px rgba(0,0,0,0.1);display:flex;align-items:center;gap:10px;font-size:0.85rem;';
    div.innerHTML = '<i class="fas fa-exclamation-circle"></i><span>' + escapeHtml(msg) + '</span><button onclick="this.parentElement.remove()" style="margin-left:auto;background:none;border:none;color:#dc2626;cursor:pointer;font-size:1.1rem;">×</button>';
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 5000);
}

function showSuccess(msg) {
    const div = document.createElement('div');
    div.style.cssText = 'position:fixed;top:20px;right:20px;z-index:100001;padding:14px 18px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;color:#065f46;max-width:400px;box-shadow:0 10px 40px rgba(0,0,0,0.1);display:flex;align-items:center;gap:10px;font-size:0.85rem;';
    div.innerHTML = '<i class="fas fa-check-circle"></i><span>' + escapeHtml(msg) + '</span><button onclick="this.parentElement.remove()" style="margin-left:auto;background:none;border:none;color:#065f46;cursor:pointer;font-size:1.1rem;">×</button>';
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

console.log('✅ teachers.js yuklandi (To\'lov rejasi + Qarzlar + Taymer)');
