// ============================================================
// STAFF ADD - YANGI XODIM / TAHRIRLASH (v3.0)
// ⭐ YANGI: Skeleton Loading (faqat forma qismi)
// ⭐ YANGI: Glassmorphism xabar (Yuklandi)
// ⭐ SAQLANGAN: Video va GIF cheksiz aylanishi
// ============================================================

let editingId = null;
let selectedAvatarFile = null;
let currentAvatarUrl = null;
let removeAvatarFlag = false;

// ============================================================
// YORDAMCHI FUNKSIYALAR
// ============================================================
function formatMoney(amount) {
    if (!amount && amount !== 0) return '0 so\'m';
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return '0 so\'m';
    return num.toLocaleString('uz-UZ') + ' so\'m';
}

function calculateSalary() {
    const salaryInput = document.getElementById('salary');
    if (!salaryInput) return;
    const salary = parseInt(salaryInput.value) || 0;

    const monthlyEl = document.getElementById('monthlyDisplay');
    const yearlyEl = document.getElementById('yearlyDisplay');
    const dailyEl = document.getElementById('dailyDisplay');

    if (monthlyEl) monthlyEl.textContent = formatMoney(salary);
    if (yearlyEl) yearlyEl.textContent = formatMoney(salary * 12);
    if (dailyEl) dailyEl.textContent = formatMoney(Math.round(salary / 30));
}

function collectWorkDays() {
    const days = [];
    const dayGroups = document.querySelectorAll('.work-day-group');

    dayGroups.forEach(group => {
        const checkbox = group.querySelector('.day-check');
        if (checkbox && checkbox.checked) {
            const dayName = group.dataset.day || 'monday';
            const dayLabels = {
                'monday': 'Dushanba', 'tuesday': 'Seshanba', 'wednesday': 'Chorshanba',
                'thursday': 'Payshanba', 'friday': 'Juma', 'saturday': 'Shanba', 'sunday': 'Yakshanba'
            };

            const slots = group.querySelectorAll('.work-slot-item');
            slots.forEach(slot => {
                const startInput = slot.querySelector('.slot-start');
                const endInput = slot.querySelector('.slot-end');
                const subjectInput = slot.querySelector('.slot-subject-input');

                const startTime = startInput ? startInput.value : '09:00';
                const endTime = endInput ? endInput.value : '18:00';
                const subject = subjectInput ? subjectInput.value.trim() : '';

                if (startTime && endTime) {
                    days.push({
                        day: dayLabels[dayName] || dayName,
                        startTime: startTime,
                        endTime: endTime,
                        subject: subject || ''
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

    if (select.value === 'other') {
        // Bo'sh qolsa "other" so'zi saqlanib ketmaydi
        return otherInput.value.trim();
    }
    return select.value;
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
    if (!div) { alert(msg); return; }
    div.textContent = msg;
    div.className = 'form-message error';
    div.style.display = 'block';
    setTimeout(() => { div.style.display = 'none'; }, 5000);
}

function showSuccess(msg) {
    const div = document.getElementById('formMessage');
    if (!div) { alert(msg); return; }
    div.textContent = msg;
    div.className = 'form-message success';
    div.style.display = 'block';
    setTimeout(() => { div.style.display = 'none'; }, 3000);
}

// ============================================================
// ⭐ YANGI: SKELETON LOADING (Faqat forma qismi)
// ============================================================
function injectStaffAddSkeletonStyles() {
    if (document.getElementById('staffAddSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'staffAddSkeletonStyles';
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
            animation: shimmerStaffAdd 1.5s infinite;
        }
        [data-theme="light"] .skeleton-box::after {
            background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent);
        }
        @keyframes shimmerStaffAdd {
            100% { transform: translateX(100%); }
        }
        .skeleton-form-section {
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 20px;
            margin-bottom: 16px;
            display: flex;
            flex-direction: column;
            gap: 16px;
        }
        .skeleton-line {
            height: 12px;
            border-radius: 6px;
        }
        .skeleton-input {
            height: 42px;
            border-radius: 8px;
            width: 100%;
        }
        .skeleton-circle {
            width: 100px; height: 100px;
            border-radius: 50%;
        }
    `;
    document.head.appendChild(style);
}

function showFormSkeleton() {
    injectStaffAddSkeletonStyles();

    const formContainer = document.querySelector('.form-container');
    if (!formContainer) return;

    const form = document.getElementById('staffForm');
    if (form) form.style.display = 'none';

    if (document.getElementById('staffAddSkeleton')) return;

    const skeleton = document.createElement('div');
    skeleton.id = 'staffAddSkeleton';
    skeleton.style.cssText = 'width: 100%; animation: fadeInSkeleton 0.3s ease;';

    // Avatar qismi
    let avatarHtml = `
        <div style="display: flex; align-items: center; gap: 20px; padding: 20px; background: var(--bg-hover); border-radius: 12px; margin-bottom: 20px;">
            <div class="skeleton-box skeleton-circle"></div>
            <div style="flex: 1; display: flex; flex-direction: column; gap: 10px;">
                <div class="skeleton-box skeleton-line" style="width: 30%;"></div>
                <div class="skeleton-box skeleton-input" style="width: 60%;"></div>
            </div>
        </div>
    `;

    // Forma qismlari (Asosiy, Aloqa, Telegram, Ish kunlari)
    let sectionsHtml = '';
    for (let i = 0; i < 3; i++) {
        sectionsHtml += `
            <div class="skeleton-form-section">
                <div class="skeleton-box skeleton-line" style="width: 20%; margin-bottom: 4px;"></div>
                <div class="skeleton-box skeleton-input"></div>
                <div style="display: flex; gap: 12px;">
                    <div class="skeleton-box skeleton-input" style="flex: 1;"></div>
                    <div class="skeleton-box skeleton-input" style="flex: 1;"></div>
                </div>
            </div>
        `;
    }

    // Tugmalar
    let actionsHtml = `
        <div style="display: flex; gap: 12px; margin-top: 20px;">
            <div class="skeleton-box skeleton-input" style="flex: 1;"></div>
            <div class="skeleton-box skeleton-input" style="flex: 1;"></div>
        </div>
    `;

    skeleton.innerHTML = avatarHtml + sectionsHtml + actionsHtml;

    if (!document.getElementById('fadeInSkeletonStyle')) {
        const style = document.createElement('style');
        style.id = 'fadeInSkeletonStyle';
        style.textContent = `@keyframes fadeInSkeleton { from { opacity: 0; } to { opacity: 1; } }`;
        document.head.appendChild(style);
    }

    // Formani o'zgartirmasdan, uning oldiga skeletni qo'shamiz
    const formCard = document.querySelector('.form-card');
    if (formCard) {
        formCard.style.display = 'none';
        formContainer.appendChild(skeleton);
    }
}

function hideFormSkeleton() {
    const skeleton = document.getElementById('staffAddSkeleton');
    if (skeleton) skeleton.remove();

    const formCard = document.querySelector('.form-card');
    if (formCard) formCard.style.display = 'block';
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
// AVATAR PREVIEW (VIDEO, GIF VA RASM UCHUN)
// ============================================================
function renderAvatarPreview() {
    const previewEl = document.getElementById('avatarPreview');
    const fullName = document.getElementById('fullName')?.value?.trim() || 'X';
    const initial = fullName.charAt(0).toUpperCase();

    if (!previewEl) return;

    let mediaHtml = '';

    if (selectedAvatarFile) {
        if (selectedAvatarFile.type.startsWith('video/')) {
            const url = URL.createObjectURL(selectedAvatarFile);
            mediaHtml = `<video src="${url}" autoplay loop muted playsinline onended="this.play()" style="width:100%;height:100%;object-fit:cover;"></video>`;
        } else if (selectedAvatarFile.type === 'image/gif') {
            const url = URL.createObjectURL(selectedAvatarFile);
            mediaHtml = `<img src="${url}" style="width:100%;height:100%;object-fit:cover;" />`;
        } else {
            const reader = new FileReader();
            reader.onload = (e) => {
                previewEl.innerHTML = `<img src="${e.target.result}" alt="Preview" />
                    <div class="overlay">
                        <i class="fas fa-camera"></i>
                        <span>Rasm</span>
                    </div>`;
            };
            reader.readAsDataURL(selectedAvatarFile);
            return;
        }
    } else if (currentAvatarUrl) {
        if (currentAvatarUrl.match(/\.(mp4|webm)$/i)) {
            mediaHtml = `<video src="${currentAvatarUrl}" autoplay loop muted playsinline onended="this.play()" style="width:100%;height:100%;object-fit:cover;"></video>`;
        } else {
            mediaHtml = `<img src="${currentAvatarUrl}" alt="Avatar" />`;
        }
    } else {
        mediaHtml = `<div class="initials" id="avatarInitials">${initial}</div>`;
    }

    previewEl.innerHTML = `${mediaHtml}
        <div class="overlay">
            <i class="fas fa-camera"></i>
            <span>Rasm</span>
        </div>`;

    const removeBtn = document.getElementById('removeAvatarBtn');
    if (removeBtn) {
        removeBtn.style.display = (selectedAvatarFile || currentAvatarUrl) ? 'inline-flex' : 'none';
    }
}

// ============================================================
// RASM / VIDEO TANLASH (KAMERA / FAYL)
// ============================================================
function openAvatarPickerDevice() {
    if (typeof AvatarUpload === 'undefined') {
        showError('Avatar moduli yuklanmagan! Sahifani yangilang.');
        return;
    }

    AvatarUpload.openFilePicker((file) => {
        AvatarMedia.processFile(file, null, (processedFile) => {
            const fixPromise = window.MediaLoop
                ? MediaLoop.fixGifFile(processedFile)
                : Promise.resolve(processedFile);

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

// ============================================================
// API ORQALI RASM YUKLASH/O'CHIRISH
// ============================================================
async function uploadStaffAvatar(staffId, file) {
    try {
        const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        const formData = new FormData();
        formData.append('avatar', file);

        const response = await fetch(window.__API_BASE_URL__ + '/api/staff/' + staffId + '/avatar', {
            method: 'POST',
            headers: { 'Authorization': 'Bearer ' + token },
            body: formData
        });

        return await response.json();
    } catch (error) {
        return { success: false, message: error.message };
    }
}

async function deleteStaffAvatar(staffId) {
    try {
        const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        const response = await fetch(window.__API_BASE_URL__ + '/api/staff/' + staffId + '/avatar', {
            method: 'DELETE',
            headers: { 'Authorization': 'Bearer ' + token }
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
    const phone = document.getElementById('phone').value.trim();
    const birthDate = document.getElementById('birthDate').value;
    const salary = parseInt(document.getElementById('salary').value) || 0;
    const description = document.getElementById('description').value.trim();
    const status = document.getElementById('status').value;
    const workDays = collectWorkDays();

    if (!fullName) { showError('F.I.SH majburiy!'); document.getElementById('fullName').focus(); return; }
    if (!position) { showError('Lavozim tanlang!'); document.getElementById('position').focus(); return; }
    if (!salary || salary <= 0) { showError('Maosh 0 dan katta bo\'lishi kerak!'); document.getElementById('salary').focus(); return; }
    if (workDays.length === 0) { showError('Kamida 1 ish kuni belgilang!'); return; }

    const botPassword = document.getElementById('staffBotPassword')?.value || '';
    if (botPassword && botPassword.length < 6) { showError('Bot paroli kamida 6 ta belgi bo\'lishi kerak!'); document.getElementById('staffBotPassword').focus(); return; }

    if (document.getElementById('staffBotToken')?.value.trim() && !window._staffBotData) {
        showError('Avval "Botni tasdiqlash" tugmasini bosing!'); document.getElementById('saveStaffBotBtn').scrollIntoView({ block: 'center' }); return;
    }

    setLoading(true);

    try {
        const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        const data = { fullName, position, gender, phone, birthDate, salary, description, status, workDays,
            salaryType: document.getElementById('salaryType')?.value || 'monthly',
            paymentTiming: document.getElementById('paymentTiming')?.value || 'end',
            workStartDate: document.getElementById('workStartDate')?.value || null
        };

        if (window._staffBotData) {
            Object.assign(data, window._staffBotData);
        }

        let url = window.__API_BASE_URL__ + '/api/staff';
        let method = 'POST';

        if (editingId) {
            url += '/' + editingId;
            method = 'PUT';
        }

        const response = await fetch(url, {
            method: method,
            headers: {
                'Authorization': 'Bearer ' + token,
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

        // Supabase "id" qaytaradi, eski MongoDB "_id" qaytarardi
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
        setTimeout(() => { window.location.href = 'staff.html'; }, 1200);

    } catch (error) {
        console.error('❌ Saqlash xatosi:', error);
        setLoading(false);
        showError('Server xatosi! Iltimos qayta urinib ko\'ring.');
    }
}

// ============================================================
// TAHRIRLASH UCHUN MA'LUMOTLARNI YUKLASH (Promise qaytaradi)
// ============================================================
async function loadStaffData(id) {
    try {
        const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        const response = await fetch(window.__API_BASE_URL__ + '/api/staff/' + id, {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        const data = await response.json();

        if (data.success && data.data) {
            const staff = data.data;

            document.getElementById('fullName').value = staff.fullName || '';

            const select = document.getElementById('position');
            const otherInput = document.getElementById('positionOther');
            const position = staff.position || '';
            const selectOptions = Array.from(select.options).map(o => o.value);

            if (selectOptions.includes(position)) {
                select.value = position;
            } else if (position) {
                select.value = 'other';
                document.getElementById('positionOtherInput').classList.add('show');
                otherInput.value = position;
            }

            if (staff.gender) {
                document.querySelectorAll('input[name="gender"]').forEach(inp => {
                    inp.checked = inp.value === staff.gender;
                    inp.closest('.gender-option').classList.toggle('active', inp.value === staff.gender);
                });
            }

            document.getElementById('phone').value = staff.phone || '';
            document.getElementById('birthDate').value = staff.birthDate || '';
            document.getElementById('salary').value = staff.salary || '';
            document.getElementById('salaryType').value = staff.salaryType || staff.salarytype || 'monthly';
            document.getElementById('paymentTiming').value = staff.paymentTiming || staff.paymenttiming || 'end';
            if (staff.workStartDate || staff.workstartdate) {
                const d=new Date(staff.workStartDate||staff.workstartdate); const w=new Date(d.getTime()+5*3600000);
                document.getElementById('workStartDate').value=`${w.getUTCFullYear()}-${String(w.getUTCMonth()+1).padStart(2,'0')}-${String(w.getUTCDate()).padStart(2,'0')}T${String(w.getUTCHours()).padStart(2,'0')}:${String(w.getUTCMinutes()).padStart(2,'0')}`;
            }
            document.getElementById('description').value = staff.description || '';
            document.getElementById('status').value = staff.status || 'active';

            if (staff.avatar) {
                currentAvatarUrl = staff.avatar;
            }
            renderAvatarPreview();

            if (staff.telegram) {
                document.getElementById('staffChannelId').value = staff.telegram.channelId || '';
                if (typeof StaffChatType !== 'undefined') StaffChatType.sync();
                if (staff.telegram.botTokenMasked) {
                    document.getElementById('staffBotToken').placeholder = "Mavjud token (o'zgartirish uchun yangisini kiriting)";
                }
            }

            if (staff.workDays && Array.isArray(staff.workDays)) {
                const dayMap = {
                    'Dushanba': 'monday', 'Seshanba': 'tuesday', 'Chorshanba': 'wednesday',
                    'Payshanba': 'thursday', 'Juma': 'friday', 'Shanba': 'saturday', 'Yakshanba': 'sunday'
                };

                const daysWithSlots = {};
                staff.workDays.forEach(day => {
                    const key = dayMap[day.day];
                    if (!daysWithSlots[key]) daysWithSlots[key] = [];
                    daysWithSlots[key].push(day);
                });

                document.querySelectorAll('.work-day-group').forEach(group => {
                    const dayKey = group.dataset.day;
                    const checkbox = group.querySelector('.day-check');
                    const slots = group.querySelector('.work-day-slots');

                    if (daysWithSlots[dayKey] && daysWithSlots[dayKey].length > 0) {
                        checkbox.checked = true;
                        group.classList.add('active');
                        slots.style.display = 'flex';

                        const existingSlots = slots.querySelectorAll('.work-slot-item');
                        const firstSlot = existingSlots[0];
                        const daysData = daysWithSlots[dayKey];

                        if (firstSlot) {
                            const startInput = firstSlot.querySelector('.slot-start');
                            const endInput = firstSlot.querySelector('.slot-end');
                            const subjectInput = firstSlot.querySelector('.slot-subject-input');
                            if (startInput) startInput.value = daysData[0].startTime || '09:00';
                            if (endInput) endInput.value = daysData[0].endTime || '18:00';
                            if (subjectInput) subjectInput.value = daysData[0].subject || '';
                        }
                    } else {
                        checkbox.checked = false;
                        group.classList.remove('active');
                        slots.style.display = 'none';
                    }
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
    const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    if (!token) { window.location.href = 'index.html'; return; }

    const user = Auth.getUser();
    if (user) {
        const userNameEl = document.getElementById('userName');
        const userInitialEl = document.getElementById('userInitial');
        if (userNameEl) userNameEl.textContent = user.fullName || 'Admin';
        if (userInitialEl) userInitialEl.textContent = Auth.getUserInitial();
    }

    // THEME
    const themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn) {
        const newBtn = themeBtn.cloneNode(true);
        themeBtn.parentNode.replaceChild(newBtn, themeBtn);
        newBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const html = document.documentElement;
            const newTheme = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            html.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
        });
    }

    // HAMBURGER
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');

    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            sidebar.classList.toggle('open');
            if (overlay) overlay.classList.toggle('show');
        });
    }
    if (overlay) {
        overlay.addEventListener('click', function() {
            sidebar.classList.remove('open');
            overlay.classList.remove('show');
        });
    }
    document.addEventListener('click', function(e) {
        if (window.innerWidth <= 768) {
            const isSidebar = sidebar && sidebar.contains(e.target);
            const isToggle = menuToggle && menuToggle.contains(e.target);
            if (!isSidebar && !isToggle && sidebar && sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
                if (overlay) overlay.classList.remove('show');
            }
        }
    });

    // AVATAR EVENT LISTENERLAR
    const avatarPreview = document.getElementById('avatarPreview');
    if (avatarPreview) {
        avatarPreview.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            openAvatarPickerCamera(); 
        });
    }

    const openCameraBtn = document.getElementById('openCameraAvatarBtn');
    if (openCameraBtn) {
        openCameraBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            openAvatarPickerCamera();
        });
    }

    const openFileBtn = document.getElementById('openFileAvatarBtn');
    if (openFileBtn) {
        openFileBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            openAvatarPickerDevice();
        });
    }

    const removeBtn = document.getElementById('removeAvatarBtn');
    if (removeBtn) {
        removeBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            removeAvatar();
        });
    }

    const fullNameInput = document.getElementById('fullName');
    if (fullNameInput) {
        fullNameInput.addEventListener('input', function() {
            if (!selectedAvatarFile && !currentAvatarUrl) {
                renderAvatarPreview();
            }
        });
    }

    // LAVOZIM BOSHQA
    const positionSelect = document.getElementById('position');
    const otherInput = document.getElementById('positionOtherInput');
    const otherInputField = document.getElementById('positionOther');

    if (positionSelect) {
        positionSelect.addEventListener('change', function() {
            if (this.value === 'other') {
                otherInput.classList.add('show');
                otherInputField.focus();
            } else {
                otherInput.classList.remove('show');
                otherInputField.value = '';
            }
        });
    }

    // GENDER
    document.querySelectorAll('.gender-option').forEach(option => {
        option.addEventListener('click', function() {
            document.querySelectorAll('.gender-option').forEach(o => o.classList.remove('active'));
            this.classList.add('active');
            const radio = this.querySelector('input[type="radio"]');
            if (radio) radio.checked = true;
        });
    });

    // ISH KUNLARI
    document.querySelectorAll('.day-check').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const group = this.closest('.work-day-group');
            const slots = group.querySelector('.work-day-slots');
            group.classList.toggle('active', this.checked);
            slots.style.display = this.checked ? 'flex' : 'none';
        });
    });

    // ADD SLOT
    document.querySelectorAll('.add-slot-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const slots = this.closest('.work-day-slots');
            const slotItem = slots.querySelector('.work-slot-item');
            const newSlot = slotItem.cloneNode(true);

            newSlot.querySelectorAll('input').forEach(inp => {
                if (inp.classList.contains('slot-start')) inp.value = '09:00';
                else if (inp.classList.contains('slot-end')) inp.value = '18:00';
                else if (inp.classList.contains('slot-subject-input')) inp.value = '';
            });

            const removeBtn2 = newSlot.querySelector('.slot-remove');
            removeBtn2.addEventListener('click', function() {
                const parent = this.closest('.work-slot-item');
                const slotsContainer = parent.closest('.work-day-slots');
                if (slotsContainer.querySelectorAll('.work-slot-item').length > 1) {
                    parent.remove();
                }
            });

            slots.insertBefore(newSlot, this);
        });
    });

    // REMOVE SLOT
    document.querySelectorAll('.slot-remove').forEach(btn => {
        btn.addEventListener('click', function() {
            const parent = this.closest('.work-slot-item');
            const slots = parent.closest('.work-day-slots');
            if (slots.querySelectorAll('.work-slot-item').length > 1) {
                parent.remove();
            }
        });
    });

    document.getElementById('staffForm').addEventListener('submit', function(e) {
        e.preventDefault();
        saveStaff();
    });

    document.getElementById('salary').addEventListener('input', calculateSalary);

    // ⭐ YUKLASH LOGIKASI (Skelet va xabar bilan)
    const params = new URLSearchParams(window.location.search);
    editingId = params.get('id');

    showFormSkeleton(); // Skeletni ko'rsatish

    if (editingId) {
        document.getElementById('pageTitle').innerHTML = '<i class="fas fa-edit"></i> Tahrirlash';
        document.getElementById('submitBtn').innerHTML = '<i class="fas fa-save"></i> Yangilash';
        
        // Ma'lumot kelgach skeletni yopamiz
        await loadStaffData(editingId);
        hideFormSkeleton();
        showGlassToast('Ma\'lumotlar yuklandi');
    } else {
        // Yangi qo'shishda sun'iy kechikish (skelet ko'rinishi uchun)
        setTimeout(() => {
            hideFormSkeleton();
            renderAvatarPreview();
            calculateSalary();
            showGlassToast('Yangi xodim qo\'shishga tayyor');
        }, 400);
    }

    const ws=document.getElementById('workStartDate'); 
    if(ws&&!ws.value){
        const d=new Date(Date.now()+5*3600000);
        ws.value=`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}T${String(d.getUTCHours()).padStart(2,'0')}:${String(d.getUTCMinutes()).padStart(2,'0')}`;
    }
});

console.log('✅ staff-add.js yuklandi (v3.0 — Skeleton Loading va Glassmorphism)');
