// ============================================================
// STAFF ADD - YANGI XODIM / TAHRIRLASH (TO'LIQ + TO'LOV REJASI)
// ============================================================

let editingId = null;
let selectedAvatarFile = null;
let currentAvatarUrl = null;
let removeAvatarFlag = false;
let initialPaymentStartRaw = '';
let initialPaymentStartIso = null;
let hasOriginalStartDate = false;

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

function toTashkentInputValue(dateInput) {
    const ms = dateInput ? new Date(dateInput).getTime() : Date.now();
    const safeMs = Number.isNaN(ms) ? Date.now() : ms;
    const t = new Date(safeMs + TASHKENT_OFFSET_MS);
    const pad = (n) => String(n).padStart(2, '0');
    return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}T${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:${pad(t.getUTCSeconds())}`;
}

function tashkentInputToIso(val) {
    if (typeof Utils !== 'undefined' && typeof Utils.tashkentInputToIso === 'function') {
        const res = Utils.tashkentInputToIso(val);
        if (res) return res;
    }
    if (!val || typeof val !== 'string') return new Date().toISOString();
    const match = val.trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (!match) {
        const d = new Date(val);
        return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
    }
    const [, y, m, d, hh, mm, ss = '00'] = match;
    const utcMs = Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss)) - TASHKENT_OFFSET_MS;
    return new Date(utcMs).toISOString();
}

function formatMoney(amount) {
    if (amount === undefined || amount === null) return "0 so'm";
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (Number.isNaN(num)) return "0 so'm";
    return Math.round(num).toLocaleString('uz-UZ') + " so'm";
}

function updatePaymentScheduleUI() {
    const typeSelect = document.getElementById('paymentType');
    const salaryLabel = document.getElementById('salaryLabel');
    const helpEl = document.getElementById('paymentTypeHelp');
    const pType = typeSelect ? typeSelect.value : 'monthly_end';

    if (salaryLabel) {
        salaryLabel.innerHTML = pType === 'daily'
            ? '<i class="fas fa-coins"></i> Kunlik summa (so\'m) <span class="required">*</span>'
            : '<i class="fas fa-coins"></i> Oylik summa (so\'m) <span class="required">*</span>';
    }

    if (helpEl) {
        if (pType === 'daily') {
            helpEl.innerHTML = '<i class="fas fa-info-circle"></i> Kunlik: boshlanish vaqtidan 24 soat o\'tgach 1-qarz yoziladi, keyin har 24 soatda';
        } else if (pType === 'monthly_advance') {
            helpEl.innerHTML = '<i class="fas fa-info-circle"></i> Oylik (oldindan): boshlanish vaqti kelishi bilan darhol 1-qarz yoziladi, keyin har oy o\'sha kun va soatda';
        } else {
            helpEl.innerHTML = '<i class="fas fa-info-circle"></i> Oylik (oy oxirida): boshlanish vaqtidan 1 oy o\'tgach 1-qarz yoziladi, keyin har oy o\'sha kun va soatda';
        }
    }
}

function calculateSalary() {
    const salaryInput = document.getElementById('salary');
    if (!salaryInput) return;
    const val = parseInt(salaryInput.value, 10) || 0;
    const pType = document.getElementById('paymentType')?.value || 'monthly_end';

    const monthlyEl = document.getElementById('monthlyDisplay');
    const yearlyEl = document.getElementById('yearlyDisplay');
    const dailyEl = document.getElementById('dailyDisplay');

    if (pType === 'daily') {
        if (dailyEl) dailyEl.textContent = formatMoney(val);
        if (monthlyEl) monthlyEl.textContent = formatMoney(val * 30);
        if (yearlyEl) yearlyEl.textContent = formatMoney(val * 365);
    } else {
        if (monthlyEl) monthlyEl.textContent = formatMoney(val);
        if (yearlyEl) yearlyEl.textContent = formatMoney(val * 12);
        if (dailyEl) dailyEl.textContent = formatMoney(Math.round(val / 30));
    }
}

function updateDayCountLabel(group) {
    if (!group) return;
    const checkbox = group.querySelector('.day-check');
    const countEl = group.querySelector('.day-count');
    if (!countEl) return;

    if (!checkbox || !checkbox.checked) {
        countEl.textContent = 'Dam olish';
        return;
    }

    const slots = group.querySelectorAll('.work-slot-item');
    if (slots.length === 1) {
        const start = slots[0].querySelector('.slot-start')?.value || '09:00';
        const end = slots[0].querySelector('.slot-end')?.value || '18:00';
        countEl.textContent = `${start} — ${end}`;
    } else {
        countEl.textContent = `${slots.length} ta vaqt`;
    }
}

function bindSlotEvents(slotItem) {
    if (!slotItem || slotItem.dataset.bound === '1') return;
    slotItem.dataset.bound = '1';

    slotItem.querySelectorAll('input[type="time"]').forEach(inp => {
        inp.addEventListener('change', () => updateDayCountLabel(slotItem.closest('.work-day-group')));
    });

    const removeBtn = slotItem.querySelector('.slot-remove');
    if (removeBtn) {
        removeBtn.addEventListener('click', function () {
            const parent = this.closest('.work-slot-item');
            const slotsContainer = parent?.closest('.work-day-slots');
            const group = parent?.closest('.work-day-group');
            if (slotsContainer && slotsContainer.querySelectorAll('.work-slot-item').length > 1) {
                parent.remove();
                updateDayCountLabel(group);
            }
        });
    }
}

function collectWorkDays() {
    const days = [];
    const dayGroups = document.querySelectorAll('.work-day-group');
    const dayLabels = {
        monday: 'Dushanba', tuesday: 'Seshanba', wednesday: 'Chorshanba',
        thursday: 'Payshanba', friday: 'Juma', saturday: 'Shanba', sunday: 'Yakshanba'
    };

    dayGroups.forEach(group => {
        const checkbox = group.querySelector('.day-check');
        if (checkbox && checkbox.checked) {
            const dayName = group.dataset.day || 'monday';
            const slots = group.querySelectorAll('.work-slot-item');
            slots.forEach(slot => {
                const startTime = slot.querySelector('.slot-start')?.value || '09:00';
                const endTime = slot.querySelector('.slot-end')?.value || '18:00';
                const subject = slot.querySelector('.slot-subject-input')?.value?.trim() || '';

                if (startTime && endTime) {
                    days.push({
                        day: dayLabels[dayName] || dayName,
                        startTime,
                        endTime,
                        subject
                    });
                }
            });
        }
    });

    return days;
}

function getPositionValue() {
    const select = document.getElementById('position');
    const otherInput = document.getElementById('positionOther');
    if (select && select.value === 'other') {
        return otherInput ? otherInput.value.trim() : '';
    }
    return select ? select.value : '';
}

function setLoading(isLoading) {
    const submitBtn = document.getElementById('submitBtn');
    if (!submitBtn) return;
    if (isLoading) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner"></span> Saqlanmoqda...';
        submitBtn.classList.add('btn-loading');
    } else {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-save"></i> ' + (editingId ? 'Yangilash' : 'Saqlash');
        submitBtn.classList.remove('btn-loading');
    }
}

function showError(msg) {
    const div = document.getElementById('formMessage');
    if (!div) return;
    div.textContent = msg;
    div.className = 'form-message error';
    div.style.display = 'flex';
    setTimeout(() => { div.style.display = 'none'; }, 5000);
}

function showSuccess(msg) {
    const div = document.getElementById('formMessage');
    if (!div) return;
    div.textContent = msg;
    div.className = 'form-message success';
    div.style.display = 'flex';
    setTimeout(() => { div.style.display = 'none'; }, 3000);
}

// ============================================================
// SKELETON LOADING
// ============================================================
function injectStaffAddSkeletonStyles() {
    if (document.getElementById('staffAddSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'staffAddSkeletonStyles';
    style.textContent = `
        #staffAddSkeleton { padding: 0 !important; box-sizing: border-box; }
        .skeleton-box { background: var(--bg-hover, #2c2c2e); border-radius: 8px; position: relative; overflow: hidden; box-sizing: border-box; }
        [data-theme="light"] .skeleton-box { background: #e4e4e7; }
        .skeleton-box::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent); transform: translateX(-100%); animation: shimmerStaffAdd 1.5s infinite; }
        [data-theme="light"] .skeleton-box::after { background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent); }
        @keyframes shimmerStaffAdd { 100% { transform: translateX(100%); } }
        @keyframes fadeInSkeleton { from { opacity: 0; } to { opacity: 1; } }
        .skeleton-line { height: 12px; border-radius: 6px; }
        .skeleton-circle { border-radius: 50%; flex-shrink: 0; }
        .sk-form-card { background: var(--surface-grad, var(--bg-card)); border: 1px solid var(--surface-border, var(--border-color)); border-radius: 14px; box-sizing: border-box; }
        .sk-form-head { display: flex; align-items: center; gap: 12px; padding: 18px 24px; border-bottom: 1px solid var(--surface-border, var(--border-color)); }
        .sk-form-body { padding: 22px 24px; display: flex; flex-direction: column; gap: 18px; }
        .sk-form-section { border: 1px solid var(--surface-border, var(--border-color)); border-radius: 12px; padding: 18px 20px; box-sizing: border-box; }
        .sk-section-title { width: 210px; max-width: 65%; height: 14px; margin-bottom: 14px; }
        .sk-field { margin-bottom: 14px; }
        .sk-field:last-child { margin-bottom: 0; }
        .sk-label { width: 130px; max-width: 60%; height: 12px; margin-bottom: 6px; }
        .sk-input { height: 42px; border-radius: 8px; width: 100%; }
        .sk-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .sk-row2 .sk-field { margin-bottom: 14px; }
        .sk-avatar-box { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 22px; border: 1px dashed var(--surface-border, var(--border-color)); border-radius: 12px; }
        .sk-calc { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 4px; }
        .sk-calc-item { height: 66px; border-radius: 12px; }
        .sk-days { display: flex; flex-direction: column; gap: 8px; }
        .sk-day { height: 46px; border-radius: 10px; }
        .sk-actions { display: flex; gap: 12px; padding-top: 6px; }
        .sk-action-btn { flex: 1; height: 46px; border-radius: 8px; }
        @media (max-width: 768px) {
            .sk-row2 { grid-template-columns: 1fr; gap: 0; }
        }
        @media (max-width: 640px) {
            .sk-calc { grid-template-columns: 1fr; }
            .sk-actions { flex-direction: column-reverse; }
        }
    `;
    document.head.appendChild(style);
}

function showFormSkeleton() {
    injectStaffAddSkeletonStyles();
    const formContainer = document.querySelector('.form-container');
    if (!formContainer) return;

    const formCard = document.querySelector('.form-card');
    if (formCard) formCard.style.display = 'none';
    if (document.getElementById('staffAddSkeleton')) return;

    const skeleton = document.createElement('div');
    skeleton.id = 'staffAddSkeleton';
    skeleton.style.cssText = 'width: 100%; animation: fadeInSkeleton 0.3s ease;';

    // Tartib haqiqiy forma bilan bir xil: karta sarlavhasi + 6 bo'lim
    // (asosiy, aloqa, profil rasmi, maosh, ish kunlari, qo'shimcha)
    // + harakat tugmalari.
    skeleton.innerHTML = `
        <div class="sk-form-card">
            <div class="sk-form-head">
                <div class="skeleton-box" style="width:40px;height:40px;border-radius:10px;flex-shrink:0;"></div>
                <div style="flex:1;min-width:0;">
                    <div class="skeleton-box skeleton-line" style="width:220px;max-width:70%;height:16px;margin-bottom:6px;"></div>
                    <div class="skeleton-box skeleton-line" style="width:170px;max-width:55%;height:12px;"></div>
                </div>
            </div>
            <div class="sk-form-body">
                <div class="sk-form-section"><div class="skeleton-box skeleton-line sk-section-title"></div><div class="sk-field"><div class="skeleton-box skeleton-line sk-label"></div><div class="skeleton-box sk-input"></div></div><div class="sk-row2"><div class="sk-field"><div class="skeleton-box skeleton-line sk-label"></div><div class="skeleton-box sk-input"></div></div><div class="sk-field"><div class="skeleton-box skeleton-line sk-label"></div><div class="skeleton-box sk-input"></div></div></div></div>
                <div class="sk-form-section"><div class="skeleton-box skeleton-line sk-section-title"></div><div class="sk-row2"><div class="sk-field"><div class="skeleton-box skeleton-line sk-label"></div><div class="skeleton-box sk-input"></div></div><div class="sk-field"><div class="skeleton-box skeleton-line sk-label"></div><div class="skeleton-box sk-input"></div></div></div></div>
                <div class="sk-form-section"><div class="skeleton-box skeleton-line sk-section-title"></div>
                    <div class="sk-avatar-box">
                        <div class="skeleton-box skeleton-circle" style="width:100px;height:100px;"></div>
                        <div class="skeleton-box skeleton-line" style="width:190px;max-width:80%;height:14px;"></div>
                        <div class="skeleton-box skeleton-line" style="width:280px;max-width:90%;height:12px;"></div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
                            <div class="skeleton-box" style="width:150px;height:38px;border-radius:8px;"></div>
                            <div class="skeleton-box" style="width:150px;height:38px;border-radius:8px;"></div>
                        </div>
                    </div></div>
                <div class="sk-form-section"><div class="skeleton-box skeleton-line sk-section-title"></div><div class="sk-row2"><div class="sk-field"><div class="skeleton-box skeleton-line sk-label"></div><div class="skeleton-box sk-input"></div><div class="skeleton-box skeleton-line" style="width:85%;height:12px;margin-top:6px;"></div></div><div class="sk-field"><div class="skeleton-box skeleton-line sk-label"></div><div class="skeleton-box sk-input"></div><div class="skeleton-box skeleton-line" style="width:85%;height:12px;margin-top:6px;"></div></div></div><div class="sk-field"><div class="skeleton-box skeleton-line sk-label"></div><div class="skeleton-box sk-input"></div><div class="skeleton-box skeleton-line" style="width:85%;height:12px;margin-top:6px;"></div></div><div class="sk-calc"><div class="skeleton-box sk-calc-item"></div><div class="skeleton-box sk-calc-item"></div><div class="skeleton-box sk-calc-item"></div></div></div>
                <div class="sk-form-section"><div class="skeleton-box skeleton-line sk-section-title"></div><div class="sk-days"><div class="skeleton-box sk-day"></div><div class="skeleton-box sk-day"></div><div class="skeleton-box sk-day"></div><div class="skeleton-box sk-day"></div><div class="skeleton-box sk-day"></div><div class="skeleton-box sk-day"></div><div class="skeleton-box sk-day"></div></div></div>
                <div class="sk-form-section"><div class="skeleton-box skeleton-line sk-section-title"></div><div class="sk-field"><div class="skeleton-box skeleton-line sk-label"></div><div class="skeleton-box" style="height:86px;border-radius:8px;"></div></div><div class="sk-field"><div class="skeleton-box skeleton-line sk-label"></div><div class="skeleton-box sk-input"></div></div></div>
                <div class="sk-actions">
                    <div class="skeleton-box sk-action-btn"></div>
                    <div class="skeleton-box sk-action-btn"></div>
                </div>
            </div>
        </div>
    `;
    formContainer.appendChild(skeleton);
}

function hideFormSkeleton() {
    const skeleton = document.getElementById('staffAddSkeleton');
    if (skeleton) skeleton.remove();

    const formCard = document.querySelector('.form-card');
    if (formCard) formCard.style.display = 'block';
    const form = document.getElementById('staffForm');
    if (form) form.style.display = 'block';
}

// ============================================================
// GLASSMORPHISM TOAST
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
    toast.innerHTML = `<i class="fas fa-check-circle" style="color: #34c759; font-size: 1.2rem;"></i> <span>${message}</span>`;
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
// AVATAR PREVIEW
// ============================================================
function renderAvatarPreview() {
    const previewEl = document.getElementById('avatarPreview');
    const fullName = document.getElementById('fullName')?.value?.trim() || 'X';
    const initial = fullName.charAt(0).toUpperCase();
    if (!previewEl) return;

    const removeBtn = document.getElementById('removeAvatarBtn');

    if (selectedAvatarFile) {
        if (selectedAvatarFile.type.startsWith('video/')) {
            const url = URL.createObjectURL(selectedAvatarFile);
            previewEl.innerHTML = `<video src="${url}" autoplay loop muted playsinline onended="this.play()" style="width:100%;height:100%;object-fit:cover;"></video><div class="overlay"><i class="fas fa-camera"></i><span>Rasm</span></div>`;
        } else if (selectedAvatarFile.type === 'image/gif') {
            const url = URL.createObjectURL(selectedAvatarFile);
            previewEl.innerHTML = `<img src="${url}" style="width:100%;height:100%;object-fit:cover;" /><div class="overlay"><i class="fas fa-camera"></i><span>Rasm</span></div>`;
        } else {
            const reader = new FileReader();
            reader.onload = (e) => {
                previewEl.innerHTML = `<img src="${e.target.result}" alt="Preview" /><div class="overlay"><i class="fas fa-camera"></i><span>Rasm</span></div>`;
            };
            reader.readAsDataURL(selectedAvatarFile);
        }
    } else if (currentAvatarUrl) {
        const mediaHtml = currentAvatarUrl.match(/\.(mp4|webm|mov|m4v)(\?|#|$)/i)
            ? `<video src="${currentAvatarUrl}" autoplay loop muted playsinline onended="this.play()" style="width:100%;height:100%;object-fit:cover;"></video>`
            : `<img src="${currentAvatarUrl}" alt="Avatar" />`;
        previewEl.innerHTML = `${mediaHtml}<div class="overlay"><i class="fas fa-camera"></i><span>Rasm</span></div>`;
    } else {
        previewEl.innerHTML = `<div class="initials" id="avatarInitials">${initial}</div><div class="overlay"><i class="fas fa-camera"></i><span>Rasm</span></div>`;
    }

    if (removeBtn) {
        removeBtn.style.display = (selectedAvatarFile || currentAvatarUrl) ? 'inline-flex' : 'none';
    }
}

function openAvatarPickerDevice() {
    if (typeof AvatarUpload === 'undefined') {
        showError('Avatar moduli yuklanmagan! Sahifani yangilang.');
        return;
    }
    AvatarUpload.openFilePicker((file) => {
        AvatarMedia.processFile(file, null, (processedFile) => {
            const fixPromise = window.MediaLoop ? MediaLoop.fixGifFile(processedFile) : Promise.resolve(processedFile);
            fixPromise.then((finalFile) => {
                selectedAvatarFile = finalFile;
                removeAvatarFlag = false;
                renderAvatarPreview();
                showSuccess('Fayl tanlandi! Saqlash tugmasini bosing.');
            });
        });
    });
}

function openAvatarPickerCamera() {
    if (typeof AvatarUpload === 'undefined') {
        showError('Avatar moduli yuklanmagan! Sahifani yangilang.');
        return;
    }
    AvatarUpload.openForNew('staff', (file) => {
        AvatarMedia.processFile(file, null, (processedFile) => {
            selectedAvatarFile = processedFile;
            removeAvatarFlag = false;
            renderAvatarPreview();
            showSuccess('Rasm tanlandi! Saqlash tugmasini bosing.');
        });
    });
}

function removeAvatar() {
    selectedAvatarFile = null;
    currentAvatarUrl = null;
    removeAvatarFlag = true;
    renderAvatarPreview();
    showSuccess('Rasm o\'chirildi (saqlashda yangilanadi)');
}

async function uploadStaffAvatar(staffId, file) {
    try {
        const formData = new FormData();
        formData.append('avatar', file);
        const response = await fetch(`${getApiBaseUrl()}/api/staff/${staffId}/avatar`, {
            method: 'POST',
            headers: { 'Authorization': 'Bearer ' + getAuthToken() },
            body: formData,
            signal: AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined
        });
        return await response.json();
    } catch (error) {
        return { success: false, message: error.message };
    }
}

async function deleteStaffAvatar(staffId) {
    try {
        const response = await fetch(`${getApiBaseUrl()}/api/staff/${staffId}/avatar`, {
            method: 'DELETE',
            headers: { 'Authorization': 'Bearer ' + getAuthToken() }
        });
        return await response.json();
    } catch (error) {
        return { success: false, message: error.message };
    }
}

// ============================================================
// ASOSIY SAQLASH
// ============================================================
async function saveStaff() {
    const fullName = document.getElementById('fullName').value.trim();
    const position = getPositionValue();
    const gender = document.querySelector('input[name="gender"]:checked')?.value || 'erkak';
    const phone = CountryPhone.value(document, 'phone');
    const birthDate = document.getElementById('birthDate').value;
    const salary = parseInt(document.getElementById('salary').value, 10) || 0;
    const paymentType = document.getElementById('paymentType')?.value || 'monthly_end';
    const startRaw = document.getElementById('paymentStartDate')?.value || '';
    const description = document.getElementById('description').value.trim();
    const status = document.getElementById('status').value;
    const workDays = collectWorkDays();

    if (!fullName) { showError('F.I.SH majburiy!'); document.getElementById('fullName').focus(); return; }
    if (!position) { showError('Lavozim tanlang!'); document.getElementById('position').focus(); return; }
    if (!salary || salary <= 0) { showError('Summa 0 dan katta bo\'lishi kerak!'); document.getElementById('salary').focus(); return; }
    if (!startRaw) { showError('Boshlanish sana va vaqtini kiriting!'); document.getElementById('paymentStartDate')?.focus(); return; }
    if (workDays.length === 0) { showError('Kamida 1 ish kuni belgilang!'); return; }



    let paymentStartDateIso;
    if (editingId && hasOriginalStartDate && startRaw === initialPaymentStartRaw && initialPaymentStartIso) {
        paymentStartDateIso = initialPaymentStartIso;
    } else {
        paymentStartDateIso = tashkentInputToIso(startRaw);
    }

    setLoading(true);

    try {
        const data = {
            fullName,
            position,
            gender,
            phone,
            birthDate,
            salary,
            paymentAmount: salary,
            paymentType,
            paymentStartDate: paymentStartDateIso,
            description,
            status,
            workDays
        };

        let url = `${getApiBaseUrl()}/api/staff`;
        let method = 'POST';
        if (editingId) {
            url += '/' + editingId;
            method = 'PUT';
        }

        const response = await fetch(url, {
            method,
            headers: {
                'Authorization': 'Bearer ' + getAuthToken(),
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        if (!result.success) {
            setLoading(false);
            showError(result.message || 'Xatolik yuz berdi!');
            return;
        }

        const staffId = editingId || result.data?.id || result.data?._id;
        if (selectedAvatarFile) {
            const avatarResult = await uploadStaffAvatar(staffId, selectedAvatarFile);
            if (!avatarResult.success) {
                showError('Xodim saqlandi, lekin rasm yuklanmadi!');
            }
        } else if (removeAvatarFlag && editingId) {
            await deleteStaffAvatar(staffId);
        }

        setLoading(false);
        showSuccess(editingId ? 'Xodim muvaffaqiyatli yangilandi!' : 'Xodim muvaffaqiyatli qo\'shildi!');
        setTimeout(() => { window.location.href = 'staff.html'; }, 300);
    } catch (error) {
        console.error('❌ Saqlash xatosi:', error);
        setLoading(false);
        showError('Server xatosi! Iltimos qayta urinib ko\'ring.');
    }
}

// ============================================================
// TAHRIRLASH UCHUN MA'LUMOTLARNI YUKLASH
// ============================================================
async function loadStaffData(id) {
    try {
        const ctrl = new AbortController(); const timer=setTimeout(()=>ctrl.abort(),15000);
        const response = await fetch(`${getApiBaseUrl()}/api/staff/${id}`, {
            headers: { 'Authorization': 'Bearer ' + getAuthToken() }, signal: ctrl.signal
        }).finally(()=>clearTimeout(timer));
        const data = await response.json();

        if (data.success && data.data) {
            const staff = data.data;
            document.getElementById('fullName').value = staff.fullName || staff.fullname || '';

            const select = document.getElementById('position');
            const otherInput = document.getElementById('positionOther');
            const position = staff.position || '';
            const selectOptions = Array.from(select.options).map(o => o.value);

            if (selectOptions.includes(position)) {
                select.value = position;
                document.getElementById('positionOtherInput').classList.remove('show');
                if (otherInput) otherInput.required = false;
            } else if (position) {
                select.value = 'other';
                document.getElementById('positionOtherInput').classList.add('show');
                if (otherInput) {
                    otherInput.value = position;
                    otherInput.required = true;
                }
            }

            if (staff.gender) {
                document.querySelectorAll('input[name="gender"]').forEach(inp => {
                    inp.checked = inp.value === staff.gender;
                    inp.closest('.gender-option')?.classList.toggle('active', inp.value === staff.gender);
                });
            }

            const phoneBox = document.querySelector('[data-cp-box="phone"]');
            if (phoneBox) { phoneBox.outerHTML = CountryPhone.html('phone', staff.phone || ''); CountryPhone.init(document, 'phone'); }
            document.getElementById('birthDate').value = staff.birthDate || staff.birthdate || '';

            const amountVal = staff.paymentAmount || staff.paymentamount || staff.salary || '';
            document.getElementById('salary').value = amountVal;
            document.getElementById('description').value = staff.description || '';
            document.getElementById('status').value = staff.status || 'active';

            const paymentTypeEl = document.getElementById('paymentType');
            const startDateEl = document.getElementById('paymentStartDate');
            const resolvedType = staff.paymentType || staff.paymenttype || 'monthly_end';
            if (paymentTypeEl) paymentTypeEl.value = resolvedType;

            const rawStartIso = staff.paymentStartDate || staff.paymentstartdate || null;
            hasOriginalStartDate = !!rawStartIso;
            initialPaymentStartIso = rawStartIso;
            const fallbackStart = rawStartIso || staff.createdAt || staff.createdat || new Date().toISOString();
            const inputVal = toTashkentInputValue(fallbackStart);
            initialPaymentStartRaw = inputVal;
            if (startDateEl) startDateEl.value = inputVal;

            updatePaymentScheduleUI();

            if (staff.avatar) currentAvatarUrl = staff.avatar;
            renderAvatarPreview();


            const workDays = staff.workDays || staff.workdays;
            if (workDays && Array.isArray(workDays)) {
                const dayMap = {
                    Dushanba: 'monday', Seshanba: 'tuesday', Chorshanba: 'wednesday',
                    Payshanba: 'thursday', Juma: 'friday', Shanba: 'saturday', Yakshanba: 'sunday'
                };
                const daysWithSlots = {};
                workDays.forEach(day => {
                    const key = dayMap[day.day];
                    if (!key) return;
                    if (!daysWithSlots[key]) daysWithSlots[key] = [];
                    daysWithSlots[key].push(day);
                });

                document.querySelectorAll('.work-day-group').forEach(group => {
                    const dayKey = group.dataset.day;
                    const checkbox = group.querySelector('.day-check');
                    const slots = group.querySelector('.work-day-slots');
                    const addBtn = slots.querySelector('.add-slot-btn');

                    if (daysWithSlots[dayKey] && daysWithSlots[dayKey].length > 0) {
                        checkbox.checked = true;
                        group.classList.add('active');
                        group.classList.remove('expanded');

                        const existingSlots = Array.from(slots.querySelectorAll('.work-slot-item'));
                        for (let i = 1; i < existingSlots.length; i++) {
                            existingSlots[i].remove();
                        }

                        const firstSlot = slots.querySelector('.work-slot-item');
                        const daysData = daysWithSlots[dayKey];

                        daysData.forEach((slotObj, idx) => {
                            const targetSlot = idx === 0 ? firstSlot : firstSlot.cloneNode(true);
                            if (idx > 0) {
                                delete targetSlot.dataset.bound;
                                slots.insertBefore(targetSlot, addBtn);
                            }
                            const startInput = targetSlot.querySelector('.slot-start');
                            const endInput = targetSlot.querySelector('.slot-end');
                            const subjectInput = targetSlot.querySelector('.slot-subject-input');
                            if (startInput) startInput.value = slotObj.startTime || '09:00';
                            if (endInput) endInput.value = slotObj.endTime || '18:00';
                            if (subjectInput) subjectInput.value = slotObj.subject || '';
                            bindSlotEvents(targetSlot);
                        });
                    } else {
                        checkbox.checked = false;
                        group.classList.remove('active');
                        group.classList.remove('expanded');
                    }

                    updateDayCountLabel(group);
                });
            } else {
                // Saqlangan jadval yo'q — hech qaysi kun belgilanmasin
                document.querySelectorAll('.work-day-group').forEach(group => {
                    const checkbox = group.querySelector('.day-check');
                    if (checkbox) checkbox.checked = false;
                    group.classList.remove('active');
                    group.classList.remove('expanded');
                    updateDayCountLabel(group);
                });
            }

            calculateSalary();
        }
    } catch (error) {
        console.error('❌ Yuklash xatosi:', error);
        showError('Ma\'lumotlarni yuklab bo\'lmadi!');
    }
}

// ============================================================
// SAHIFA YUKLANGANDA
// ============================================================
document.addEventListener('DOMContentLoaded', async function() {
    if (window.__staffAddInit) return;
    window.__staffAddInit = true;
    if (!getAuthToken()) { window.location.href = 'index.html'; return; }
    const phoneMount = document.getElementById('phoneMount');
    if (phoneMount) { phoneMount.innerHTML = CountryPhone.html('phone', ''); CountryPhone.init(document, 'phone'); }

    const user = Auth.getUser();
    if (user) {
        const userNameEl = document.getElementById('userName');
        const userInitialEl = document.getElementById('userInitial');
        if (userNameEl) userNameEl.textContent = user.fullName || 'Admin';
        if (userInitialEl) userInitialEl.textContent = Auth.getUserInitial();
    }

    document.getElementById('avatarPreview')?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openAvatarPickerCamera(); });
    document.getElementById('openCameraAvatarBtn')?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openAvatarPickerCamera(); });
    document.getElementById('openFileAvatarBtn')?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openAvatarPickerDevice(); });
    document.getElementById('removeAvatarBtn')?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); removeAvatar(); });

    document.getElementById('fullName')?.addEventListener('input', () => {
        if (!selectedAvatarFile && !currentAvatarUrl) renderAvatarPreview();
    });

    document.querySelectorAll('.gender-option').forEach(option => {
        option.addEventListener('click', function() {
            document.querySelectorAll('.gender-option').forEach(o => o.classList.remove('active'));
            this.classList.add('active');
            const radio = this.querySelector('input[type="radio"]');
            if (radio) radio.checked = true;
        });
    });

    document.querySelectorAll('.day-check').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const group = this.closest('.work-day-group');
            group.classList.toggle('active', this.checked);
            if (!this.checked) group.classList.remove('expanded');
            updateDayCountLabel(group);
        });
    });

    document.querySelectorAll('.work-slot-item').forEach(bindSlotEvents);

    document.querySelectorAll('.work-day-header').forEach(header => {
        if (header.dataset.expandBound === '1') return;
        header.dataset.expandBound = '1';
        header.addEventListener('click', function(e) {
            if (e.target.closest('.day-check')) return;
            this.closest('.work-day-group')?.classList.toggle('expanded');
        });
    });

    document.querySelectorAll('.add-slot-btn').forEach(btn => {
        if (btn.dataset.addBound === '1') return;
        btn.dataset.addBound = '1';
        btn.addEventListener('click', function() {
            const slots = this.closest('.work-day-slots');
            const group = this.closest('.work-day-group');
            const slotItem = slots.querySelector('.work-slot-item');
            const newSlot = slotItem.cloneNode(true);
            delete newSlot.dataset.bound;
            newSlot.querySelectorAll('input').forEach(inp => {
                if (inp.classList.contains('slot-start')) inp.value = '09:00';
                else if (inp.classList.contains('slot-end')) inp.value = '18:00';
                else if (inp.classList.contains('slot-subject-input')) inp.value = '';
            });
            slots.insertBefore(newSlot, this);
            bindSlotEvents(newSlot);
            updateDayCountLabel(group);
        });
    });

    document.getElementById('staffForm')?.addEventListener('submit', function(e) {
        e.preventDefault();
        saveStaff();
    });

    document.getElementById('salary')?.addEventListener('input', calculateSalary);
    document.getElementById('paymentType')?.addEventListener('change', function() {
        updatePaymentScheduleUI();
        calculateSalary();
    });

    const params = new URLSearchParams(window.location.search);
    editingId = params.get('id');

    const startDateInput = document.getElementById('paymentStartDate');
    if (startDateInput && !editingId && !startDateInput.value) {
        startDateInput.value = toTashkentInputValue(Date.now());
    }
    updatePaymentScheduleUI();

    showFormSkeleton();

    if (editingId) {
        const titleEl = document.getElementById('pageTitle');
        const cardTitleEl = document.getElementById('formCardTitle');
        const submitEl = document.getElementById('submitBtn');
        if (titleEl) titleEl.innerHTML = '<i class="fas fa-edit"></i> Xodimni tahrirlash';
        if (cardTitleEl) cardTitleEl.textContent = 'Xodim ma\'lumotlarini tahrirlash';
        if (submitEl) submitEl.innerHTML = '<i class="fas fa-save"></i> Yangilash';
        try { await loadStaffData(editingId); } finally { hideFormSkeleton(); }
        showGlassToast('Ma\'lumotlar yuklandi');
    } else {
        setTimeout(() => {
            hideFormSkeleton();
            renderAvatarPreview();
            calculateSalary();
            showGlassToast('Yangi xodim qo\'shishga tayyor');
        }, 350);
    }
});
