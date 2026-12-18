// ============================================================
// SETTINGS - SOZLAMALAR (To'liq: Profil, Brend, Telegram, Qurilmalar)
// ⭐ TUZATILDI: Brend nomi (18 ta belgi), Loop himoyasi, Oq fon
// ⭐ YANGILANDI: Saqlash paytida avtomatik yangilanish to'xtatildi
// ============================================================

// Markaz nomi: sarlavha (Auth.updateUI) o'qiydigan manba bilan bir xil —
// user.schoolName, bo'sh bo'lsa sarlavhadagi standart nom. Maydon bo'sh
// qolmasligi uchun shu qiymat yoziladi; saqlanganda DB ga (schoolname)
// yozilib, sarlavha ham shu nomni ko'rsatadi.
function centerNameOf(user) {
    return (user && (user.schoolName || user.schoolname || user.centerName
        || user.organizationName || user.companyName)) || "Nurli Ta'lim Markazi";
}

let deleteAccountInProgress = false;
let telegramSettings = null;
let isSavingBrand = false; // ⭐ Saqlash jarayonini kuzatish uchun himoya

// ═══════════════════════════════════════════════════════════
// ⭐ SKELETON LOADING FUNKSIYALARI
// ═══════════════════════════════════════════════════════════
function injectSettingsSkeletonStyles() {
    if (document.getElementById('settingsSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'settingsSkeletonStyles';
    style.textContent = `
        /* skeleton.css mobil paddingi container paddingiga qo'shilib ketmasin */
        #settingsSkeleton { padding: 0 !important; }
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
            animation: shimmerSettings 1.5s infinite;
        }
        [data-theme="light"] .skeleton-box::after {
            background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent);
        }
        @keyframes shimmerSettings { 100% { transform: translateX(100%); } }
        @keyframes fadeInSettingsSkeleton { from { opacity: 0; } to { opacity: 1; } }
        @media (prefers-reduced-motion: reduce) {
            .skeleton-box::after { animation: none; }
        }
        /* bg-hover fonli bloklar ichida chiziqlar ko'rinishi uchun */
        #settingsSkeleton .profile-display .skeleton-box,
        #settingsSkeleton .brand-preview-wrapper .skeleton-box {
            background: var(--bg-card);
        }
        @media (max-width: 768px) {
            /* Real theme-option mobilda qator: balandlik ~45 */
            #settingsSkeleton .skeleton-theme-option { height: 45px !important; }
            /* Real settings-actions mobilda ustun, tugmalar to'liq kenglik */
            #settingsSkeleton .skeleton-action-btn { width: 100% !important; }
        }
    `;
    document.head.appendChild(style);
}

function showSettingsSkeleton() {
    injectSettingsSkeletonStyles();
    const container = document.querySelector('.settings-container');
    if (!container) return;
    Array.from(container.children).forEach(child => { child.style.display = 'none'; });
    if (document.getElementById('settingsSkeleton')) return;

    // Real 7 karta: Profil, Brend, Tashqi ko'rinish, Til, Telegram,
    // Qurilmalar, Xavfli hudud. Real klasslar ishlatilgani uchun
    // padding/mobil tartib avtomatik mos keladi.
    const title = (w) => `<div class="skeleton-box" style="width:${w}px; max-width:70%; height:18px; margin-bottom:16px;"></div>`;
    const line = (w, h, extra = '') => `<div class="skeleton-box" style="width:${w}; height:${h}px; ${extra}"></div>`;
    const formGroup = (labelW, hint = false, last = false) => `
        <div style="margin-bottom:${last ? 18 : 14}px;">
            ${line(labelW + 'px', 14, 'margin-bottom:6px;')}
            ${line('100%', 44)}
            ${hint ? line('55%', 11, 'margin-top:6px;') : ''}
        </div>`;
    const btn = (w, h = 39) => `<div class="skeleton-box skeleton-action-btn" style="width:${w}px; max-width:100%; height:${h}px; flex-shrink:0;"></div>`;
    const deviceCard = (current) => `
        <div class="device-card${current ? ' current' : ''}">
            <div class="device-header">
                <div class="skeleton-box" style="width:40px; height:34px; flex-shrink:0;"></div>
                <div class="device-info">
                    ${line('150px', 14, 'max-width:80%; margin-bottom:4px;')}
                    ${line('220px', 11, 'max-width:95%;')}
                </div>
                <div class="skeleton-box" style="width:32px; height:28px; flex-shrink:0;"></div>
            </div>
            <div class="device-footer">
                ${line('110px', 11)}
                ${line('130px', 11)}
            </div>
        </div>`;

    const skeleton = document.createElement('div');
    skeleton.id = 'settingsSkeleton';
    skeleton.style.cssText = 'display: flex; flex-direction: column; gap: 16px; width: 100%; animation: fadeInSettingsSkeleton 0.3s ease;';
    skeleton.innerHTML = `
        <div class="settings-card" aria-hidden="true">
            ${title(110)}
            <div class="profile-display">
                ${[150, 190, 140].map(w => `
                    <div class="field">
                        <span class="label"><span class="skeleton-box" style="display:block; width:70px; height:13px;"></span></span>
                        <span class="value"><span class="skeleton-box" style="display:block; width:${w}px; max-width:60vw; height:13px;"></span></span>
                    </div>`).join('')}
            </div>
            ${formGroup(110)}${formGroup(90)}${formGroup(170, false, true)}
            ${btn(112)}
        </div>

        <div class="settings-card" aria-hidden="true">
            ${title(190)}
            <div class="brand-preview-wrapper">
                <div class="skeleton-box" style="width:80px; height:80px; border-radius:14px; flex-shrink:0;"></div>
                <div class="brand-preview-actions">
                    <div class="brand-preview-buttons">${btn(150, 31)}</div>
                    ${line('260px', 12, 'max-width:100%;')}
                </div>
            </div>
            ${formGroup(110, true, true)}
            ${btn(112)}
        </div>

        <div class="settings-card" aria-hidden="true">
            ${title(180)}
            <div class="theme-options">
                <div class="skeleton-box skeleton-theme-option" style="flex:1; min-width:80px; height:74px;"></div>
                <div class="skeleton-box skeleton-theme-option" style="flex:1; min-width:80px; height:74px;"></div>
            </div>
            ${line('220px', 12, 'max-width:80%; margin-top:12px;')}
        </div>

        <div class="settings-card" aria-hidden="true">
            ${title(80)}
            <div style="display:flex; gap:8px; flex-wrap:wrap; padding:4px 0;">
                ${[1,2,3].map(() => '<div class="skeleton-box" style="width:112px; height:40px; border-radius:10px;"></div>').join('')}
            </div>
        </div>

        <div class="settings-card telegram" aria-hidden="true">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:16px;">
                ${line('150px', 18)}
                <div class="skeleton-box" style="width:112px; height:24px; border-radius:20px; margin-left:auto; flex-shrink:0;"></div>
            </div>
            <div class="telegram-info">
                ${line('130px', 13, 'margin-bottom:10px;')}
                ${[92, 88, 95, 90, 45, 60].map(w => line(w + '%', 12, 'margin:0 0 8px 20px; max-width:calc(100% - 20px);')).join('')}
            </div>
            ${formGroup(110, true)}${formGroup(150, true, true)}
            <div class="settings-actions" style="gap:8px;">${btn(112)}${btn(136, 34)}${btn(112, 34)}</div>
            <div style="margin-top:16px; padding-top:16px; border-top:1px solid var(--border-color);">
                ${line('200px', 15, 'max-width:80%; margin-bottom:10px;')}
                <div class="settings-actions" style="gap:8px; margin-bottom:12px;">${btn(168, 34)}${btn(196, 34)}</div>
                ${line('92%', 12, 'margin-bottom:6px;')}
                ${line('64%', 12, 'margin-bottom:12px;')}
                <div style="height:108px; box-sizing:border-box; border:1px dashed var(--border-color); border-radius:10px; background:var(--bg-hover); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px;">
                    <div class="skeleton-box" style="width:28px; height:28px; border-radius:50%;"></div>
                    ${line('240px', 13, 'max-width:80%;')}
                </div>
            </div>
        </div>

        <div class="settings-card" aria-hidden="true">
            ${title(140)}
            ${line('320px', 13, 'max-width:90%; margin-bottom:16px;')}
            ${deviceCard(true)}
            <div class="device-divider">
                ${line('140px', 13)}
                ${btn(156, 24)}
            </div>
            ${deviceCard(false)}
            <div class="device-footer-note">
                ${line('85%', 12)}
            </div>
        </div>

        <div class="settings-card danger" aria-hidden="true">
            ${title(160)}
            ${line('88%', 13, 'margin-bottom:6px;')}
            ${line('52%', 13, 'margin-bottom:14px;')}
            <div class="settings-actions">${btn(112, 34)}${btn(176, 34)}</div>
        </div>
    `;
    container.appendChild(skeleton);
}

function hideSettingsSkeleton() {
    const skeleton = document.getElementById('settingsSkeleton');
    if (skeleton) skeleton.remove();
    const container = document.querySelector('.settings-container');
    if (container) {
        Array.from(container.children).forEach(child => {
            if (child.id !== 'settingsSkeleton') child.style.display = ''; 
        });
    }
}

function showGlassToast(message) {
    const existing = document.querySelector('.glass-toast');
    if (existing) existing.remove();
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const toast = document.createElement('div');
    toast.className = 'glass-toast';
    toast.style.cssText = `
        position: fixed; top: 85px; left: 50%; transform: translateX(-50%) translateY(-20px);
        z-index: 100000; padding: 12px 24px;
        background: ${isDark ? 'rgba(30, 30, 35, 0.6)' : 'rgba(255, 255, 255, 0.6)'};
        backdrop-filter: blur(16px) saturate(180%); -webkit-backdrop-filter: blur(16px) saturate(180%);
        border: 1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.4)'};
        border-radius: 30px; box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.15);
        color: var(--text-primary); font-family: 'Inter', sans-serif; font-size: 0.9rem; font-weight: 600;
        display: flex; align-items: center; gap: 10px; opacity: 0;
        transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    `;
    toast.innerHTML = `<i class="fas fa-check-circle" style="color: #34c759; font-size: 1.2rem;"></i><span>${message}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '1'; toast.style.transform = 'translateX(-50%) translateY(0)'; }, 50);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(-50%) translateY(-20px)'; setTimeout(() => toast.remove(), 400); }, 3000);
}

// ============================================================
// DOMContentLoaded
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    if (!token) { window.location.href = 'index.html'; return; }

    showSettingsSkeleton();

    const themeObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.attributeName === 'data-theme') { applyLogoBackground(); applyLogoBackgroundToSidebar(); }
        });
    });
    themeObserver.observe(document.documentElement, { attributes: true });

    document.addEventListener('profileUpdated', function(e) {
        const user = e.detail?.user;
        if (user) { renderProfileAvatar(user); loadSettings(); }
    });

    const user = Auth.getUser();
    if (user) {
        document.getElementById('userName').textContent = user.fullName || 'Admin';
        document.getElementById('userInitial').textContent = Auth.getUserInitial();
        // Yozilayotgan maydon fon yangilanishida bosib ketilmaydi
        const setIfNotFocused = (id, value) => {
            const el = document.getElementById(id);
            if (el && document.activeElement !== el) el.value = value;
        };
        setIfNotFocused('settingsName', user.fullName || '');
        setIfNotFocused('settingsPhone', user.phone || '');
        setIfNotFocused('settingsSchool', centerNameOf(user));
        document.getElementById('profileNameDisplay').textContent = user.fullName || '-';
        document.getElementById('profileEmailDisplay').textContent = user.email || '-';
        document.getElementById('profilePhoneDisplay').textContent = user.phone || '-';
    }

    const languageContainer = document.getElementById('languageSelector');
    if (languageContainer && typeof I18N !== 'undefined') {
        languageContainer.innerHTML = '';
        const selector = I18N.createLanguageSelector();
        languageContainer.appendChild(selector);
        I18N.updateUI();
    }

    // Tugmalar darhol ishlashi kerak: server javobini kutmasdan ulaymiz
    // (profil rasmi Kamera/Galareya modali ham shu yerda ulanadi)
    setupListeners();
    // Profil (markaz nomi ham) serverdan yangilanadi — lokal kesh eski bo'lishi mumkin
    await Promise.all([loadTelegramSettings(), loadTelegramUsers(), loadDevices(),
        Auth.syncProfile().catch(() => null)]);
    loadSettings();

    setTimeout(() => { hideSettingsSkeleton(); showGlassToast('Sozlamalar yuklandi'); }, 400); 

    // ⭐ Har 10 sekundda serverdan tekshirish (Brend yozilayotganda to'xtatiladi)
    setInterval(async function() {
        if (isSavingBrand) return; 
        const result = await Auth.syncProfile();
        if (result && result.changed) loadSettings();
    }, 10000);

    setInterval(function() { loadDevices(); }, 30000);
});

// ============================================================
// SETUP LISTENERS
// ============================================================
function setupListeners() {
    const saveBtn = document.getElementById('saveProfileBtn');
    if (saveBtn) {
        const newBtn = saveBtn.cloneNode(true);
        saveBtn.parentNode.replaceChild(newBtn, saveBtn);
        newBtn.addEventListener('click', saveProfile);
    }

    const logoutBtn = document.getElementById('settingsLogout');
    if (logoutBtn) {
        const newBtn = logoutBtn.cloneNode(true);
        logoutBtn.parentNode.replaceChild(newBtn, logoutBtn);
        newBtn.addEventListener('click', async function() {
            if (await appConfirm('Haqiqatan ham chiqmoqchimisiz?')) Auth.logout();
        });
    }

    const changePasswordForm = document.getElementById('changePasswordForm');
    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', changeOwnPassword);
    }

    const deleteBtn = document.getElementById('deleteAccountBtn');
    if (deleteBtn) {
        const newBtn = deleteBtn.cloneNode(true);
        deleteBtn.parentNode.replaceChild(newBtn, deleteBtn);
        newBtn.addEventListener('click', deleteAccount);
    }

    document.querySelectorAll('.theme-option').forEach(function(btn) {
        btn.addEventListener('click', function() {
            const theme = this.dataset.themeValue;
            if (!theme) return;
            const html = document.documentElement;
            if (theme === 'auto') {
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                html.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
            } else {
                html.setAttribute('data-theme', theme);
            }
            localStorage.setItem('theme', theme);
            updateThemeUI();

            const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
            if (token) {
                fetch(window.__API_BASE_URL__ + '/api/auth/theme', {
                    method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                    body: JSON.stringify({ theme: theme })
                }).catch(function(err) {});
            }
        });
    });

    const uploadAvatarBtn = document.getElementById('uploadProfileAvatarBtn');
    if (uploadAvatarBtn) {
        const newBtn = uploadAvatarBtn.cloneNode(true);
        uploadAvatarBtn.parentNode.replaceChild(newBtn, uploadAvatarBtn);
        const openProfilePicker = function() {
            const handle = (file) => {
                // Staff/teacher/student kabi: rasm kesiladi (crop), GIF/video o'zicha (20s/5MB tekshiruv bilan)
                if (typeof AvatarMedia !== 'undefined' && typeof AvatarMedia.processFile === 'function') {
                    AvatarMedia.processFile(file, null, (processed) => uploadProfileAvatarFile(processed));
                } else uploadProfileAvatarFile(file);
            };
            if (typeof AvatarUpload !== 'undefined' && typeof AvatarUpload.openForNew === 'function') {
                AvatarUpload.openForNew('profile', handle); // Kamera + Galareya modali
            } else {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = 'image/*,video/mp4,video/webm,video/quicktime,video/x-m4v,.mov,.m4v';
                input.onchange = (e) => { const f = e.target.files[0]; if (f) handle(f); };
                input.click();
            }
        };
        newBtn.addEventListener('click', openProfilePicker);
        const previewEl = document.getElementById('profileAvatarPreview');
        if (previewEl) { previewEl.style.cursor = 'pointer'; previewEl.title = 'Profil rasmini o\'zgartirish'; previewEl.addEventListener('click', openProfilePicker); }
    }

    const removeAvatarBtn = document.getElementById('removeProfileAvatarBtn');
    if (removeAvatarBtn) {
        const newBtn = removeAvatarBtn.cloneNode(true);
        removeAvatarBtn.parentNode.replaceChild(newBtn, removeAvatarBtn);
        newBtn.addEventListener('click', async function() {
            if (!(await appConfirm("Profil rasmini o'chirmoqchimisiz?"))) return;
            const originalHtml = newBtn.innerHTML;
            newBtn.disabled = true;
            newBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> O\'chirilmoqda...';
            try {
                const result = await API.deleteProfileAvatar();
                if (result.success) {
                    showSuccess("✅ Profil rasmi o'chirildi!");
                    const user = Auth.getUser();
                    if (user) {
                        user.avatar = null;
                        if (Auth.markMediaChanged) Auth.markMediaChanged();
                        localStorage.setItem('customerUser', JSON.stringify(user));
                        sessionStorage.setItem('customerUser', JSON.stringify(user));
                        Auth.updateUI(user);
                    }
                    loadSettings();
                } else {
                    showError(result.message || 'Xatolik!');
                }
            } catch (error) {
                showError('Tarmoq xatosi!');
            } finally {
                newBtn.disabled = false;
                newBtn.innerHTML = originalHtml;
            }
        });
    }

    const uploadLogoBtn = document.getElementById('uploadLogoBtn');
    if (uploadLogoBtn) {
        const newBtn = uploadLogoBtn.cloneNode(true);
        uploadLogoBtn.parentNode.replaceChild(newBtn, uploadLogoBtn);
        newBtn.addEventListener('click', function() {
            // Profil rasmi kabi: Kamera + Galareya, rasm kesiladi (crop),
            // GIF/video o'zicha yuklanadi (20s/5MB tekshiruv bilan) (b133)
            const handle = (file) => {
                if (typeof AvatarMedia !== 'undefined' && typeof AvatarMedia.processFile === 'function') {
                    AvatarMedia.processFile(file, null, (processed) => uploadLogoFile(processed), {
                        shape: 'rounded', format: 'png', outputSize: 512,
                        title: 'Logoni moslashtirish',
                        hint: 'Logoni sudrab, kattalashtirib <b>kvadrat ichiga</b> moslang. Tashqarisi kesib tashlanadi.'
                    });
                } else uploadLogoFile(file);
            };
            if (typeof AvatarUpload !== 'undefined' && typeof AvatarUpload.openForNew === 'function') {
                AvatarUpload.openForNew('logo', handle);
            } else {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = 'image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm,video/quicktime,video/x-m4v,.mov,.m4v';
                input.onchange = async (e) => {
                    const file = e.target.files[0];
                    if (!file) return;
                    if (file.size > 5 * 1024 * 1024) return showError('5 MB dan oshmasligi kerak!');
                    handle(file);
                };
                input.click();
            }
        });
    }

    const removeLogoBtn = document.getElementById('removeLogoBtn');
    if (removeLogoBtn) {
        const newBtn = removeLogoBtn.cloneNode(true);
        removeLogoBtn.parentNode.replaceChild(newBtn, removeLogoBtn);
        newBtn.addEventListener('click', async function() {
            if (!(await appConfirm('Logoni o\'chirmoqchimisiz?'))) return;
            const originalHtml = newBtn.innerHTML;
            newBtn.disabled = true;
            newBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> O\'chirilmoqda...';
            const result = await API.deleteLogo();
            newBtn.disabled = false;
            newBtn.innerHTML = originalHtml;
            if (result.success) {
                showSuccess('✅ Logo o\'chirildi!');
                const user = Auth.getUser();
                if (user) {
                    user.logo = null;
                    if (Auth.markMediaChanged) Auth.markMediaChanged();
                    localStorage.setItem('customerUser', JSON.stringify(user));
                    sessionStorage.setItem('customerUser', JSON.stringify(user));
                    Auth.updateUI(user);
                }
                loadSettings();
            } else {
                showError(result.message || 'Xatolik!');
            }
        });
    }

    const brandForm = document.getElementById('brandForm');
    if (brandForm) {
        brandForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const brandNameInput = document.getElementById('settingsBrandName');
            const brandName = brandNameInput.value.trim();
            
            if (!brandName) return showBrandMessage('❌ Brend nomini kiriting!', 'error');
            if (brandName.length > 18) return showBrandMessage('❌ Maksimal 18 ta belgi!', 'error');
            
            const btn = document.getElementById('saveBrandBtn');
            const originalHtml = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';
            
            // ⭐ Saqlash boshlandi, orqa fondagi yangilanishni to'xtatamiz
            isSavingBrand = true; 

            try {
                const result = await API.put('/api/auth/profile', { brandName });
                
                btn.disabled = false;
                btn.innerHTML = originalHtml;
                
                const savedBrand = result.user && (result.user.brandName || result.user.brandname);
                if (result.success && savedBrand === brandName) {
                    showBrandMessage('✅ Brend nomi saqlandi!', 'success');
                    const user = Auth.getUser() || {};
                    user.brandName = savedBrand;
                    if (result.user.logo !== undefined) user.logo = result.user.logo;
                    localStorage.setItem('customerUser', JSON.stringify(user));
                    sessionStorage.setItem('customerUser', JSON.stringify(user));
                    Auth.updateUI(user);
                    Auth.updateSidebarBrand(user);
                    brandNameInput.blur();
                } else if (result.success) {
                    showBrandMessage('❌ Brend nomi saqlanmadi, qayta urining!', 'error');
                } else {
                    showBrandMessage('❌ ' + (result.message || 'Xatolik!'), 'error');
                }
            } catch (error) {
                btn.disabled = false;
                btn.innerHTML = originalHtml;
                showBrandMessage('❌ Tarmoq xatosi!', 'error');
            } finally {
                // ⭐ 3 soniyadan keyin himoyani o'chiramiz
                setTimeout(() => { isSavingBrand = false; }, 3000);
            }
        });
    }

    const saveTgBtn = document.getElementById('saveTelegramBtn');
    if (saveTgBtn) {
        const newBtn = saveTgBtn.cloneNode(true);
        saveTgBtn.parentNode.replaceChild(newBtn, saveTgBtn);
        newBtn.addEventListener('click', saveTelegramSettings);
    }
    const testTgBtn = document.getElementById('testTelegramBtn');
    if (testTgBtn) {
        const newBtn = testTgBtn.cloneNode(true);
        testTgBtn.parentNode.replaceChild(newBtn, testTgBtn);
        newBtn.addEventListener('click', testTelegram);
    }
    const deleteTgBtn = document.getElementById('deleteTelegramBtn');
    if (deleteTgBtn) {
        const newBtn = deleteTgBtn.cloneNode(true);
        deleteTgBtn.parentNode.replaceChild(newBtn, deleteTgBtn);
        newBtn.addEventListener('click', deleteTelegramSettings);
    }
    const setupWebhookBtn = document.getElementById('setupWebhookBtn');
    if (setupWebhookBtn) {
        const newBtn = setupWebhookBtn.cloneNode(true);
        setupWebhookBtn.parentNode.replaceChild(newBtn, setupWebhookBtn);
        newBtn.addEventListener('click', setupWebhook);
    }
    const refreshUsersBtn = document.getElementById('refreshUsersBtn');
    if (refreshUsersBtn) {
        const newBtn = refreshUsersBtn.cloneNode(true);
        refreshUsersBtn.parentNode.replaceChild(newBtn, refreshUsersBtn);
        newBtn.addEventListener('click', loadTelegramUsers);
    }
}

// ═══════════════════════════════════════════════════════════
// PROFIL RASMI (header avatar barcha sahifalarda Auth.updateUI orqali)
// ═══════════════════════════════════════════════════════════
function renderProfileAvatar(user) {
    const preview = document.getElementById('profileAvatarPreview');
    const removeBtn = document.getElementById('removeProfileAvatarBtn');
    if (!preview) return;
    const avatar = user && user.avatar;
    if (avatar) {
        const base = String(avatar);
        const current = preview.querySelector('img, video');
        const currentSrc = current ? (current.getAttribute('data-avatar-src') || '') : '';
        if (currentSrc !== base) {
            const isVideo = /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(avatar);
            preview.innerHTML = isVideo
                ? `<video data-avatar-src="${base}" src="${avatar}" autoplay loop muted playsinline preload="auto"></video>`
                : `<img data-avatar-src="${base}" src="${avatar}" alt="Profil rasmi" />`;
            const media = preview.querySelector('img, video');
            if (media) media.addEventListener('error', () => {
                preview.innerHTML = `<span id="profileAvatarInitial">${Auth.getUserInitial()}</span>`;
                if (removeBtn) removeBtn.style.display = 'none';
            });
            const v = preview.querySelector('video');
            if (v && window.MediaLoop) MediaLoop.setupVideo(v);
            const i = preview.querySelector('img');
            if (i && window.MediaLoop) MediaLoop.setupGif(i);
        }
        if (removeBtn) removeBtn.style.display = 'inline-flex';
    } else {
        preview.innerHTML = `<span id="profileAvatarInitial">${Auth.getUserInitial()}</span>`;
        if (removeBtn) removeBtn.style.display = 'none';
    }
}

async function uploadProfileAvatarFile(file, isRetry) {
    const btn = document.getElementById('uploadProfileAvatarBtn');
    const preview = document.getElementById('profileAvatarPreview');
    const originalHtml = btn ? btn.innerHTML : '';
    const previousHtml = preview ? preview.innerHTML : '';
    let objectUrl = null;
    const setProgress = (pct) => {
        if (btn) btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Yuklanmoqda... ' + pct + '%';
        const label = preview && preview.querySelector('.profile-avatar-loading span');
        if (label) label.textContent = pct + '%';
    };
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Yuklanmoqda... 0%'; }
    if (preview && file) {
        // Darhol ko'rinadi: yuklash tugamasdan yangi rasm previewda chiqadi
        objectUrl = URL.createObjectURL(file);
        const isVideo = /^video\//.test(file.type) || /\.(mp4|webm|mov|m4v)$/i.test(file.name || '');
        preview.style.position = 'relative';
        preview.innerHTML = (isVideo
            ? `<video src="${objectUrl}" autoplay loop muted playsinline></video>`
            : `<img src="${objectUrl}" alt="Profil rasmi" />`)
            + '<div class="profile-avatar-loading" style="position:absolute;inset:0;border-radius:50%;background:rgba(0,0,0,.5);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:.8rem;font-weight:700;">'
            + '<i class="fas fa-spinner fa-spin" style="font-size:1.3rem;"></i><span>0%</span></div>';
    }
    try {
        const result = await API.uploadProfileAvatar(file, setProgress);
        if (result.success && result.avatar) {
            setProgress(100);
            showSuccess('✅ Profil rasmi yuklandi!');
            const user = Auth.getUser() || {};
            user.avatar = result.avatar + (result.avatar.includes('?') ? '&' : '?') + 'v=' + Date.now();
            localStorage.setItem('customerUser', JSON.stringify(user));
            sessionStorage.setItem('customerUser', JSON.stringify(user));
            if (Auth.markMediaChanged) Auth.markMediaChanged();
            Auth.updateUI(user);          // header darhol, reloadsiz
            renderProfileAvatar(user);    // preview darhol
            document.dispatchEvent(new CustomEvent('profileUpdated', { detail: { user } }));
            try { localStorage.setItem('cludeProfileAvatarChanged', String(Date.now())); } catch (e) {}
            // Serverda haqiqatan saqlanganini tekshiramiz: /me eski qiymat
            // qaytarsa bir marta qayta yuklaymiz (rasm qaytib qolmasin)
            if (!isRetry) {
                try {
                    const me = await API.get('/api/auth/me');
                    const serverBase = me && me.user && me.user.avatar ? String(me.user.avatar).split('?')[0] : null;
                    if (serverBase !== String(result.avatar).split('?')[0]) {
                        return uploadProfileAvatarFile(file, true);
                    }
                } catch (e) { /* tekshiruv xatosi yuklashni buzmaydi */ }
            }
        } else {
            if (preview) preview.innerHTML = previousHtml;
            showError(result.message || 'Profil rasmi yuklashda xatolik!');
        }
    } catch (error) {
        if (preview) preview.innerHTML = previousHtml;
        showError('Tarmoq xatosi!');
    } finally {
        if (objectUrl) setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        if (btn) { btn.disabled = false; btn.innerHTML = originalHtml; }
    }
}

// ═══════════════════════════════════════════════════════════
// LOGO YUKLASH JARAYONI
// ═══════════════════════════════════════════════════════════
async function uploadLogoFile(file) {
    const useWhiteBg = await appConfirm("Logo orqa foni qanday bo'lishi kerak?", { okText: 'Oq fon', cancelText: 'Shaffof' });
    const bgPref = useWhiteBg ? 'white' : 'transparent';
    localStorage.setItem('logoBgPreference', bgPref);

    const newBtn = document.getElementById('uploadLogoBtn');
    const originalHtml = newBtn.innerHTML;
    newBtn.disabled = true;
    newBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Yuklanmoqda... 0%';

    // Darhol preview (istalgan o'lcham, kesilmaydi)
    const logoPreviewEl = document.getElementById('brandLogoPreview');
    const prevHtml = logoPreviewEl ? logoPreviewEl.innerHTML : '';
    let objectUrl = null;
    if (logoPreviewEl && file) {
        objectUrl = URL.createObjectURL(file);
        const isVid = /^video\//.test(file.type || '') || /\.(mp4|webm|mov|m4v)$/i.test(file.name || '');
        logoPreviewEl.innerHTML = isVid
            ? `<video src="${objectUrl}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:contain;display:block;opacity:.6;"></video>`
            : `<img src="${objectUrl}" style="width:100%;height:100%;object-fit:contain;display:block;opacity:.6;" />`;
    }

    try {
        const result = await API.uploadLogo(file, (pct) => {
            newBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Yuklanmoqda... ' + pct + '%';
        });
        if (result.success) {
            showSuccess('✅ Logo muvaffaqiyatli yuklandi!');
            const cacheBusterUrl = result.logo + (result.logo.includes('?') ? '&' : '?') + 't=' + Date.now();

            const user = Auth.getUser() || {};
            user.logo = cacheBusterUrl;
            if (result.user && result.user.brandName) user.brandName = result.user.brandName;
            localStorage.setItem('customerUser', JSON.stringify(user));
            sessionStorage.setItem('customerUser', JSON.stringify(user));
            if (Auth.markMediaChanged) Auth.markMediaChanged();
            Auth.updateUI(user);
            Auth.updateSidebarBrand({ ...user, logo: cacheBusterUrl });

            const logoPreview = document.getElementById('brandLogoPreview');
            const removeLogoBtn = document.getElementById('removeLogoBtn');
            
            if (logoPreview && removeLogoBtn && result.logo) {
                const isVideo = /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(result.logo);
                
                if (isVideo) {
                    logoPreview.innerHTML = `<video src="${cacheBusterUrl}" autoplay loop muted playsinline preload="auto" style="width:100%;height:100%;object-fit:contain;display:block;"></video>`;
                    const video = logoPreview.querySelector('video');
                    if (video && window.MediaLoop) MediaLoop.setupVideo(video);
                } else {
                    logoPreview.innerHTML = `<img src="${cacheBusterUrl}" style="width:100%;height:100%;object-fit:contain;display:block;" />`;
                    const img = logoPreview.querySelector('img');
                    if (img && window.MediaLoop) MediaLoop.setupGif(img);
                }
                removeLogoBtn.style.display = 'inline-flex';
            }
            applyLogoBackground();
            applyLogoBackgroundToSidebar();
        } else {
            if (logoPreviewEl) logoPreviewEl.innerHTML = prevHtml;
            showError(result.message || 'Logo yuklashda xatolik!');
        }
    } catch (error) {
        if (logoPreviewEl) logoPreviewEl.innerHTML = prevHtml;
        showError('Tarmoq xatosi!');
    } finally {
        if (objectUrl) setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
        newBtn.disabled = false;
        newBtn.innerHTML = originalHtml;
    }
}

function applyLogoBackground() {
    const logoPreview = document.getElementById('brandLogoPreview');
    if (!logoPreview) return;
    const pref = localStorage.getItem('logoBgPreference') || 'transparent';
    const hasMedia = logoPreview.querySelector('img, video') !== null;

    if (pref === 'white' && hasMedia) {
        // ⭐ Qora fon o'rniga toza oq rang
        logoPreview.style.setProperty('background', '#ffffff', 'important');
        logoPreview.style.setProperty('padding', '6px', 'important');
        logoPreview.style.setProperty('border-radius', '12px', 'important');
    } else {
        logoPreview.style.setProperty('background', 'transparent', 'important');
        logoPreview.style.setProperty('padding', '0', 'important');
    }
}

function applyLogoBackgroundToSidebar() {
    const sidebarIcon = document.querySelector('.sidebar-brand .brand-icon');
    if (!sidebarIcon) return;
    const pref = localStorage.getItem('logoBgPreference') || 'transparent';
    const hasMedia = sidebarIcon.querySelector('img, video') !== null;

    if (!hasMedia) {
        // Standart toj logo: fon/rang sidebar.css dan keladi (dark: oq fon +
        // qora toj). Inline transparent qo'yilsa qora toj qora fonda yo'qoladi.
        sidebarIcon.style.removeProperty('background');
        sidebarIcon.style.removeProperty('padding');
        sidebarIcon.style.removeProperty('border-radius');
        return;
    }
    sidebarIcon.style.setProperty('border', '1px solid var(--border-color)', 'important');
    sidebarIcon.style.setProperty('border-radius', '8px', 'important');
    if (pref === 'white') {
        sidebarIcon.style.setProperty('background', '#ffffff', 'important');
        sidebarIcon.style.setProperty('padding', '4px', 'important');
    } else {
        sidebarIcon.style.setProperty('background', 'transparent', 'important');
        sidebarIcon.style.setProperty('padding', '0', 'important');
    }
}

function showBrandMessage(msg, type) {
    const div = document.getElementById('brandMessage');
    if (!div) return;
    div.textContent = msg;
    div.className = 'form-message ' + type;
    div.style.display = 'flex';
    setTimeout(() => { div.style.display = 'none'; }, 4000);
}

// ============================================================
// LOAD SETTINGS (Profil + Brend)
// ============================================================
function loadSettings() {
    try {
        const user = Auth.getUser();
        if (!user) return;

        // Yozilayotgan maydon fon yangilanishida bosib ketilmaydi
        const setIfNotFocused = (id, value) => {
            const el = document.getElementById(id);
            if (el && document.activeElement !== el) el.value = value;
        };
        setIfNotFocused('settingsName', user.fullName || '');
        setIfNotFocused('settingsPhone', user.phone || '');
        setIfNotFocused('settingsSchool', centerNameOf(user));
        document.getElementById('profileNameDisplay').textContent = user.fullName || '-';
        document.getElementById('profileEmailDisplay').textContent = user.email || '-';
        document.getElementById('profilePhoneDisplay').textContent = user.phone || '-';
        document.getElementById('userName').textContent = user.fullName || 'Admin';
        document.getElementById('userInitial').textContent = (user.fullName || 'A').charAt(0).toUpperCase();
        renderProfileAvatar(user);

        const brandNameInput = document.getElementById('settingsBrandName');
        // ⭐ Inputda yozayotgan bo'lsa, matnni o'chirmaslik himoyasi
        if (brandNameInput && document.activeElement !== brandNameInput) {
            const newValue = (user.brandName === 'Clude CRM' ? 'CludeCRM' : user.brandName) || 'CludeCRM';
            if (brandNameInput.value !== newValue) {
                brandNameInput.value = newValue;
            }
        }

        const logoPreview = document.getElementById('brandLogoPreview');
        const removeLogoBtn = document.getElementById('removeLogoBtn');

        if (logoPreview && removeLogoBtn) {
            if (user.logo) {
                const isVideo = /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(user.logo);
                const baseUserLogo = user.logo;
                const currentMedia = logoPreview.querySelector('video, img');
                let currentSrc = currentMedia ? (currentMedia.getAttribute('src') || '') : '';
                /* full src incl ?t= */

                if (currentSrc !== baseUserLogo) {
                    if (isVideo) {
                        logoPreview.innerHTML = `<video src="${user.logo}" autoplay loop muted playsinline preload="auto" style="width:100%;height:100%;object-fit:contain;display:block;"></video>`;
                    } else {
                        logoPreview.innerHTML = `<img src="${user.logo}" style="width:100%;height:100%;object-fit:contain;display:block;" />`;
                    }
                }

                // ⭐ MediaLoop ni har doim ishga tushiramiz
                const v = logoPreview.querySelector('video');
                if (v && window.MediaLoop) MediaLoop.setupVideo(v);
                const i = logoPreview.querySelector('img');
                if (i && window.MediaLoop) MediaLoop.setupGif(i);
                
                removeLogoBtn.style.display = 'inline-flex';
            } else {
                logoPreview.innerHTML = `<i class="fas fa-crown" style="font-size:2rem;color:var(--btn-primary-text);"></i>`;
                removeLogoBtn.style.display = 'none';
            }
        }

        applyLogoBackground();
        applyLogoBackgroundToSidebar();

        const languageContainer = document.getElementById('languageSelector');
        if (languageContainer && typeof I18N !== 'undefined') {
            languageContainer.innerHTML = '';
            const selector = I18N.createLanguageSelector();
            languageContainer.appendChild(selector);
            I18N.updateUI();
        }

        updateThemeUI();
    } catch (error) {
        console.error('❌ loadSettings xatosi:', error);
    }
}

// ============================================================
// TELEGRAM SOZLAMALARI
// ============================================================
async function loadTelegramSettings() {
    try {
        const token = Auth.getToken();
        if (!token) return;
        const response = await API.getTelegramSettings();
        if (response.success) {
            const settings = response.settings;
            telegramSettings = settings;
            const tokenInput = document.getElementById('telegramBotToken');
            if (tokenInput) {
                tokenInput.value = settings.botToken || '';
                tokenInput.placeholder = settings.botTokenSet ? 'Saqlangan — yangilash uchun yangi tokenni kiriting' : '123456789:ABCdefGHIjklMNOpqrsTUVwxyz';
            }
            const channelInput = document.getElementById('telegramChannelId');
            if (channelInput) channelInput.value = settings.channelId || '';
            updateTelegramStatusBadge(settings);
        } else {
            const badge = document.getElementById('telegramStatusBadge');
            if (badge) {
                badge.className = 'telegram-status warning';
                badge.innerHTML = '<i class="fas fa-exclamation-circle"></i> Holatni yuklab bo\'lmadi';
            }
        }
    } catch (error) {
        const badge = document.getElementById('telegramStatusBadge');
        if (badge) {
            badge.className = 'telegram-status warning';
            badge.innerHTML = '<i class="fas fa-exclamation-circle"></i> Holatni yuklab bo\'lmadi';
        }
    }
}

function updateTelegramStatusBadge(settings) {
    const badge = document.getElementById('telegramStatusBadge');
    if (!badge) return;
    // botTokenSet kelmasa ham username borligi ulanganlik belgisi
    if (settings.botUsername && !settings.botTokenSet) settings = { ...settings, botTokenSet: true };
    if (!settings.botTokenSet && !settings.channelId) {
        badge.className = 'telegram-status not-connected';
        badge.innerHTML = '<i class="fas fa-circle"></i> Sozlanmagan';
        return;
    }
    if (!settings.botTokenSet) {
        badge.className = 'telegram-status warning';
        badge.innerHTML = '<i class="fas fa-exclamation-circle"></i> To\'liq emas';
        return;
    }
    if (!settings.channelId) {
        // Kanal ID ixtiyoriy: token bor, kanal yo'q — bot ulangan hisoblanadi
        badge.className = settings.verified ? 'telegram-status connected' : 'telegram-status warning';
        badge.innerHTML = settings.verified
            ? '<i class="fas fa-check-circle"></i> Bot ulangan (kanal yo\'q)'
            : '<i class="fas fa-exclamation-circle"></i> Bot saqlangan (kanal yo\'q)';
        if (settings.botUsername) badge.title = `Bot: @${settings.botUsername}`;
        return;
    }
    if (settings.verified) {
        badge.className = 'telegram-status connected';
        badge.innerHTML = '<i class="fas fa-check-circle"></i> Ulangan';
        if (settings.botUsername) badge.title = `Bot: @${settings.botUsername}`;
    } else {
        badge.className = 'telegram-status warning';
        badge.innerHTML = '<i class="fas fa-exclamation-circle"></i> Tekshirilmagan';
    }
}

async function saveTelegramSettings() {
    const botTokenInput = document.getElementById('telegramBotToken').value.trim();
    const rawChannelId = document.getElementById('telegramChannelId').value.trim();
    const normalizeChannelId = (v) => { let s = String(v||'').trim().replace(/^https?:\/\/(t\.me|telegram\.me)\//i,'').replace(/\/$/,''); if (/^-?\d+$/.test(s)) return s; s = s.replace(/^@/,''); return /^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(s) ? '@'+s : null; };
    const channelId = rawChannelId ? normalizeChannelId(rawChannelId) : '';
    // Kanal ID ixtiyoriy: -100... yoki @username / t.me/username
    if (rawChannelId && !channelId) return showTelegramMessage('❌ Kanal ID noto\'g\'ri format!\n\n📌 Misol: -1001234567890 yoki @kanal_nomi', 'error');

    const isNewToken = botTokenInput && !botTokenInput.includes('...');
    if (!isNewToken && !telegramSettings?.botTokenSet) return showTelegramMessage('❌ Bot Token kiritilishi shart!', 'error');

    const btn = document.getElementById('saveTelegramBtn');
    const originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';

    try {
        const payload = { channelId, enabled: true };
        if (isNewToken) payload.botToken = botTokenInput;

        const result = await API.updateTelegramSettings(payload);
        if (result.success && result.verified) {
            let msg = channelId ? '✅ Sozlamalar saqlandi va kanal tekshirildi!\n\n' : '✅ Bot ulandi! Kanal ID kiritilmadi (ixtiyoriy).\n\n';
            if (result.verification) {
                msg += `🤖 Bot: @${result.verification.botUsername || '?'}\n`;
                if (result.verification.channelTitle) msg += `📢 Kanal: ${result.verification.channelTitle}\n`;
            }
            msg += '\n\n💡 Endi "Webhook o\'rnatish" tugmasini bosing!';
            showTelegramMessage(msg, 'success');
            await loadTelegramSettings();
        } else if (result.success && !result.verified) {
            showTelegramMessage(`⚠️ Sozlamalar saqlandi, lekin:\n\n${result.message}`, 'error');
            await loadTelegramSettings();
        } else {
            showTelegramMessage(result.message || 'Xatolik!', 'error');
        }
    } catch (error) {
        showTelegramMessage('Server xatosi!', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = originalHtml;
    }
}

async function testTelegram() {
    const btn = document.getElementById('testTelegramBtn');
    const originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Yuborilmoqda...';
    try {
        const result = await API.testTelegramConnection();
        if (result.success) {
            showTelegramMessage('✅ Test xabar yuborildi!', 'success');
            await loadTelegramSettings();
        } else {
            showTelegramMessage(result.message || 'Test muvaffaqiyatsiz!', 'error');
        }
    } catch (error) {
        showTelegramMessage('Server xatosi!', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = originalHtml;
    }
}

async function deleteTelegramSettings() {
    if (!(await appConfirm('Telegram sozlamalarini o\'chirmoqchimisiz?'))) return;
    const btn = document.getElementById('deleteTelegramBtn');
    const originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> O\'chirilmoqda...';
    try {
        const token = Auth.getToken();
        const response = await fetch(window.__API_BASE_URL__ + '/api/settings/telegram', {
            method: 'DELETE', headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        if (data.success) {
            showTelegramMessage('✅ Sozlamalar o\'chirildi!', 'success');
            document.getElementById('telegramBotToken').value = '';
            document.getElementById('telegramChannelId').value = '';
            telegramSettings = null;
            updateTelegramStatusBadge({ botTokenSet: false, channelId: '', verified: false });
            await loadTelegramUsers();
        } else {
            showTelegramMessage(data.message || 'Xatolik!', 'error');
        }
    } catch (error) {
        showTelegramMessage('Server xatosi!', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = originalHtml;
    }
}

function showTelegramMessage(msg, type) {
    const div = document.getElementById('telegramMessage');
    if (!div) return;
    div.textContent = msg;
    div.className = 'form-message ' + type;
    div.style.display = 'flex';
    div.style.whiteSpace = 'pre-line';
    setTimeout(function() { div.style.display = 'none'; }, 8000);
}

async function setupWebhook() {
    const btn = document.getElementById('setupWebhookBtn');
    const originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> O\'rnatilmoqda...';
    try {
        const token = Auth.getToken();
        const response = await fetch(window.__API_BASE_URL__ + '/api/settings/telegram/setup-webhook', {
            method: 'POST', headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        if (data.success) {
            showTelegramMessage('✅ Webhook muvaffaqiyatli o\'rnatildi!', 'success');
        } else {
            showTelegramMessage('❌ ' + (data.message || 'Xatolik!'), 'error');
        }
    } catch (error) {
        showTelegramMessage('❌ Tarmoq xatosi!', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = originalHtml;
    }
}

async function loadTelegramUsers() {
    try {
        const container = document.getElementById('telegramUsersList');
        if (!container) return;
        container.innerHTML = `<div class="text-muted" style="text-align:center;padding:20px 0;"><i class="fas fa-spinner fa-spin"></i> Yuklanmoqda...</div>`;
        
        const token = Auth.getToken();
        const response = await fetch(window.__API_BASE_URL__ + '/api/settings/telegram/users', {
            headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }
        });
        const data = await response.json();

        if (!data.success) {
            container.innerHTML = `<div class="text-muted" style="text-align:center;padding:20px 0;"><i class="fas fa-exclamation-circle" style="color:var(--color-danger);"></i> Ma'lumot yuklanmadi</div>`;
            return;
        }
        if (!data.data || data.data.length === 0) {
            container.innerHTML = `
                <div style="text-align:center;padding:24px 16px;background:var(--bg-hover);border-radius:10px;border:1px dashed var(--border-color);">
                    <i class="fas fa-user-plus" style="font-size:1.5rem;color:var(--text-muted);opacity:0.5;margin-bottom:8px;display:block;"></i>
                    <p style="font-size:0.85rem;color:var(--text-muted);margin:0 0 8px 0;">Hozircha hech kim botga ulanmagan</p>
                </div>`;
            return;
        }

        const grouped = { teacher: [], student: [], staff: [] };
        data.data.forEach(u => { if (grouped[u.linkedEntityType]) grouped[u.linkedEntityType].push(u); });

        const roleLabels = {
            teacher: { label: 'O\'qituvchilar', icon: 'fa-chalkboard-teacher', color: '#34c759' },
            student: { label: 'O\'quvchilar', icon: 'fa-graduation-cap', color: '#8e8e93' },
            staff: { label: 'Botga ulangan xodimlar', icon: 'fa-users', color: '#007aff' }
        };

        let html = '';
        Object.keys(grouped).forEach(type => {
            const users = grouped[type];
            if (users.length === 0) return;
            const meta = roleLabels[type];

            html += `<div style="margin-bottom:16px;"><div style="font-size:0.75rem;font-weight:700;color:${meta.color};margin-bottom:8px;display:flex;align-items:center;gap:6px;"><i class="fas ${meta.icon}"></i> ${meta.label} (${users.length})</div><div style="display:flex;flex-direction:column;gap:6px;">`;

            users.forEach(u => {
                const date = u.createdAt ? formatUzDateNumeric(u.createdAt) : '';
                html += `
                    <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--bg-hover);border-radius:8px;border:1px solid var(--border-color);">
                        <div style="width:36px;height:36px;border-radius:50%;background:${meta.color};color:white;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:0.85rem;flex-shrink:0;">${(u.firstName || 'U').charAt(0).toUpperCase()}</div>
                        <div style="flex:1;min-width:0;">
                            <div style="font-weight:600;font-size:0.85rem;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${u.entityName || 'Noma\'lum'}</div>
                            <div style="font-size:0.72rem;color:var(--text-muted);display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                <span><i class="fas fa-phone"></i> ${u.phone || '-'}</span>
                                ${u.telegramUsername ? `<span><i class="fab fa-telegram"></i> @${u.telegramUsername}</span>` : ''}
                                ${date ? `<span><i class="far fa-calendar"></i> ${date}</span>` : ''}
                            </div>
                        </div>
                        <button onclick="unlinkTelegramUser('${u._id}')" title="Ulanishni uzish" style="background:#fee2e2;color:#dc2626;border:none;border-radius:6px;width:30px;height:30px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;"><i class="fas fa-unlink" style="font-size:0.75rem;"></i></button>
                    </div>`;
            });
            html += `</div></div>`;
        });
        container.innerHTML = html;
    } catch (error) {
        const container = document.getElementById('telegramUsersList');
        if (container) container.innerHTML = `<div class="text-muted" style="text-align:center;padding:20px 0;"><i class="fas fa-exclamation-circle" style="color:var(--color-danger);"></i> Tarmoq xatosi!</div>`;
    }
}

async function unlinkTelegramUser(id) {
    if (!(await appConfirm('Haqiqatan ham bu foydalanuvchining Telegram ulanishini uzmoqchimisiz?'))) return;
    try {
        const token = Auth.getToken();
        const response = await fetch(window.__API_BASE_URL__ + '/api/settings/telegram/users/' + id, {
            method: 'DELETE', headers: { 'Authorization': 'Bearer ' + token }
        });
        const data = await response.json();
        if (data.success) { showSuccess('Ulanish uzildi!'); loadTelegramUsers(); }
        else showError(data.message || 'Xatolik!');
    } catch (error) { showError('Tarmoq xatosi!'); }
}

// ============================================================
// THEME UI
// ============================================================
function updateThemeUI() {
    const currentTheme = localStorage.getItem('theme') || 'light';
    const actualTheme = document.documentElement.getAttribute('data-theme');
    document.querySelectorAll('.theme-option').forEach(function(btn) {
        btn.classList.toggle('active', btn.dataset.themeValue === currentTheme);
    });
    const statusText = document.getElementById('themeStatus');
    if (statusText) {
        const themeNames = { light: 'Yorug\'', dark: 'Qorong\'u' };
        if (currentTheme === 'auto') {
            statusText.textContent = 'Hozirgi holat: Avtomatik (' + (themeNames[actualTheme] || actualTheme) + ')';
        } else {
            statusText.textContent = 'Hozirgi holat: ' + (themeNames[actualTheme] || actualTheme);
        }
    }
}

// ============================================================
// PROFILNI SAQLASH
// ============================================================
async function saveProfile(e) {
    e.preventDefault();
    const fullName = document.getElementById('settingsName').value.trim();
    const phone = document.getElementById('settingsPhone').value.trim();
    const schoolName = document.getElementById('settingsSchool').value.trim();
    if (!fullName) return showProfileMessage('To\'liq ism majburiy!', 'error');

    const btn = document.getElementById('saveProfileBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';

    try {
        const data = await API.put('/api/auth/profile', { fullName, phone, schoolName });
        if (data.success) {
            const user = Auth.getUser();
            if (user) {
                user.fullName = data.user?.fullName || fullName;
                user.phone = data.user?.phone ?? phone;
                user.schoolName = data.user?.schoolName || schoolName;
                localStorage.setItem('customerUser', JSON.stringify(user));
                sessionStorage.setItem('customerUser', JSON.stringify(user));
                Auth.updateUI(user);
            }
            document.getElementById('userName').textContent = fullName;
            document.getElementById('userInitial').textContent = fullName.charAt(0).toUpperCase();
            document.getElementById('profileNameDisplay').textContent = fullName;
            document.getElementById('profilePhoneDisplay').textContent = phone || '-';
            showProfileMessage('✅ Profil muvaffaqiyatli yangilandi!', 'success');
            document.dispatchEvent(new CustomEvent('profileUpdated', { detail: { user: user } }));
            localStorage.setItem('customerLastAuth', '0');
        } else {
            showProfileMessage(data.message || 'Xatolik yuz berdi!', 'error');
        }
    } catch (error) {
        showProfileMessage('Server xatosi! Qayta urinib ko\'ring.', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
    }
}

function showProfileMessage(msg, type) {
    const div = document.getElementById('profileMessage');
    if (!div) return;
    div.textContent = msg;
    div.className = 'form-message ' + type;
    div.style.display = 'flex';
    setTimeout(function() { div.style.display = 'none'; }, 5000);
}

// ============================================================
// QURILMALAR
// ============================================================
let _devicesCache = [];

async function loadDevices() {
    const container = document.getElementById('devicesList');
    try {
        const response = await API.get('/api/auth/sessions');
        if (response.success) renderDevices(response.data || [], response.currentSessionId);
        else if (container) container.innerHTML = `<div class="devices-empty"><p>Qurilmalarni yuklab bo'lmadi</p></div>`;
    } catch (error) {
        if (container) container.innerHTML = `<div class="devices-empty"><p>Qurilmalarni yuklab bo'lmadi</p></div>`;
    }
}

function escDevice(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function relativeTimeUz(date) {
    if (!date) return "Noma'lum vaqt";
    const diff = Date.now() - new Date(date).getTime();
    if (isNaN(diff)) return "Noma'lum vaqt";
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'Hozir faol';
    if (min < 60) return min + ' daqiqa oldin';
    const hours = Math.floor(min / 60);
    if (hours < 24) return hours + ' soat oldin';
    const days = Math.floor(hours / 24);
    if (days < 30) return days + ' kun oldin';
    return formatDate(date);
}

function renderDevices(sessions, currentId) {
    const container = document.getElementById('devicesList');
    if (!container) return;
    _devicesCache = sessions || [];
    const countEl = document.getElementById('devicesCount');
    if (countEl) countEl.textContent = _devicesCache.length ? `Ulangan qurilmalar: ${_devicesCache.length} ta` : 'Ulangan qurilmalar';
    const terminateAllBtn = document.getElementById('terminateAllBtn');
    if (terminateAllBtn) terminateAllBtn.style.display = _devicesCache.some(d => !d.isCurrent && d.id !== currentId) ? '' : 'none';

    if (!_devicesCache.length) {
        container.innerHTML = `<div class="devices-empty"><i class="fas fa-mobile-alt"></i><p>Qurilmalar topilmadi</p></div>`;
        return;
    }
    container.innerHTML = _devicesCache.map(device => {
        const isCurrent = device.isCurrent || device.id === currentId;
        const meta = [device.browser, device.os].filter(Boolean).join(' · ') || 'CludeCRM';
        return `
        <div class="device-card${isCurrent ? ' current' : ''}">
            <div class="device-header">
                <div class="device-icon">${getDeviceIcon(device.deviceType)}</div>
                <div class="device-info">
                    <div class="device-name">${escDevice(device.deviceName || 'Qurilma')}${isCurrent ? '<span class="badge-current">Joriy</span>' : ''}</div>
                    <div class="device-details">
                        <span class="device-app"><i class="fas fa-globe"></i> ${escDevice(meta)}</span>
                        <span class="device-location"><i class="fas fa-map-marker-alt"></i> ${escDevice(device.location || "Joylashuv noma'lum")}</span>
                    </div>
                </div>
                <div class="device-actions">
                    <button class="btn-rename" type="button" onclick="renameDevice('${escDevice(device.id)}')" title="Qurilma nomini o'zgartirish"><i class="fas fa-pen"></i></button>
                    <button class="btn-terminate" type="button" onclick="terminateSession('${escDevice(device.id)}')" title="Sessiyani tugatish"><i class="fas fa-power-off"></i><span>Tugatish</span></button>
                </div>
            </div>
            <div class="device-footer">
                <span class="device-time"><i class="far fa-clock"></i> ${isCurrent ? 'Hozir faol' : escDevice(relativeTimeUz(device.lastActive))}</span>
                <span class="device-ip"><i class="fas fa-network-wired"></i> IP: <button type="button" class="device-ip-value" onclick="copyDeviceIp(this)" title="IP manzilni nusxalash">${escDevice(device.ip || "Noma'lum")}</button></span>
                ${(device.lastSeen || device.lastActive) ? `<span class="device-last"><i class="fas fa-sign-in-alt"></i> Oxirgi kirish: ${escDevice(formatDate(device.lastSeen || device.lastActive))}</span>` : ''}
                ${device.firstSeen ? `<span class="device-first"><i class="fas fa-calendar-alt"></i> Birinchi kirish: ${escDevice(formatDate(device.firstSeen))}</span>` : ''}
            </div>
        </div>`;
    }).join('');
}

function getDeviceIcon(type) {
    if (type === 'phone') return '<i class="fas fa-mobile-alt"></i>';
    if (type === 'tablet') return '<i class="fas fa-tablet-alt"></i>';
    return '<i class="fas fa-desktop"></i>';
}

async function copyDeviceIp(btn) {
    if (btn.dataset.copying) return;
    const ip = btn.textContent.trim();
    try {
        await navigator.clipboard.writeText(ip);
        btn.dataset.copying = '1';
        btn.textContent = 'Nusxalandi'; // i18n: Copied / Скопировано
        setTimeout(() => { btn.textContent = ip; delete btn.dataset.copying; }, 1200);
    } catch (e) { /* clipboard ruxsati bo'lmasa jim */ }
}

async function renameDevice(deviceId) {
    const device = _devicesCache.find(d => String(d.id) === String(deviceId));
    const currentName = device ? (device.deviceName || 'Qurilma') : 'Qurilma';
    const newName = await appPrompt('Qurilma nomini kiriting:', currentName, { okText: 'Saqlash' });
    if (newName === null) return;
    if (newName.trim() === '') { showError('Qurilma nomi kiritilishi kerak!'); return; }
    try {
        const response = await API.put(`/api/auth/sessions/${encodeURIComponent(deviceId)}/rename`, { deviceName: newName.trim() });
        if (response.success) { showSuccess('Qurilma nomi yangilandi!'); loadDevices(); }
        else showError(response.message || 'Xatolik yuz berdi!');
    } catch (error) { showError('Server xatosi!'); }
}

async function terminateSession(deviceId) {
    const device = _devicesCache.find(d => String(d.id) === String(deviceId));
    const isCurrent = !!(device && device.isCurrent);
    const msg = isCurrent
        ? "Bu joriy qurilma — sessiyani tugatsangiz tizimdan chiqib ketasiz. Davom etasizmi?"
        : 'Haqiqatan ham bu qurilmadagi sessiyani tugatmoqchimisiz? U qayta kirishi kerak bo\'ladi.';
    if (!(await appConfirm(msg))) return;
    try {
        const response = await API.delete(`/api/auth/sessions/${encodeURIComponent(deviceId)}`);
        if (response.success) {
            if (isCurrent || response.isCurrent) { Auth.logout(); return; }
            showSuccess('Sessiya tugatildi!');
            loadDevices();
        } else showError(response.message || 'Xatolik yuz berdi!');
    } catch (error) { showError('Server xatosi!'); }
}

async function terminateAllSessions() {
    if (!(await appConfirm("Barcha boshqa qurilmalardagi sessiyalarni tugatmoqchimisiz? (Joriy qurilma qoladi)"))) return;
    try {
        const response = await API.delete('/api/auth/sessions/terminate-all');
        if (response.success) { showSuccess('Barcha boshqa sessiyalar tugatildi!'); loadDevices(); }
        else showError(response.message || 'Xatolik yuz berdi!');
    } catch (error) { showError('Server xatosi!'); }
}

function formatDate(date) {
    if (!date) return "Noma'lum vaqt";
    try {
        const d = new Date(date);
        return d.toLocaleString('uz-UZ', {
            timeZone: 'Asia/Tashkent', year: 'numeric', month: '2-digit',
            day: '2-digit', hour: '2-digit', minute: '2-digit'
        });
    } catch (error) { return "Noma'lum vaqt"; }
}

// ============================================================
// HISOB O'CHIRISH
// ============================================================
async function deleteAccount() {
    if (deleteAccountInProgress) return;
    if (!(await appConfirm('⚠️ Haqiqatan ham hisobingizni o\'chirmoqchimisiz?'))) return;
    if (!(await appConfirm('⛔ Bu amal qaytarib bo\'lmaydi! Barcha ma\'lumotlaringiz o\'chib ketadi. Davom etmoqchimisiz?'))) return;

    const password = await appPrompt('Xavfsizlik uchun parolingizni kiriting:', '', { type: 'password', okText: 'Davom etish', placeholder: 'Parol', autocomplete: 'current-password' });
    if (password === null) return;
    if (!password || password.trim() === '') { showDeleteMessage('❌ Parol kiritilmadi!', 'error'); return; }

    deleteAccountInProgress = true;
    const btn = document.getElementById('deleteAccountBtn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> O\'chirilmoqda...'; }

    try {
        const checkResult = await API.post('/api/auth/check-password', { password });
        if (!checkResult.success) {
            showDeleteMessage('❌ Parol noto\'g\'ri!', 'error');
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-trash"></i> Hisobni o\'chirish'; }
            deleteAccountInProgress = false;
            return;
        }

        const result = await API.delete('/api/auth/delete-account');
        if (result.success) {
            showDeleteMessage('✅ Hisobingiz muvaffaqiyatli o\'chirildi!', 'success');
            setTimeout(() => { Auth.logout(); }, 2000);
        } else {
            showDeleteMessage('❌ Xatolik: ' + (result.message || 'Noma\'lum xatolik'), 'error');
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-trash"></i> Hisobni o\'chirish'; }
            deleteAccountInProgress = false;
        }
    } catch (error) {
        showDeleteMessage('❌ Server xatosi! Qayta urinib ko\'ring.', 'error');
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-trash"></i> Hisobni o\'chirish'; }
        deleteAccountInProgress = false;
    }
}

function showChangePasswordMessage(msg, type) {
    const div = document.getElementById('changePasswordMessage');
    if (!div) { if (type === 'success') showSuccess(msg); else showError(msg); return; }
    div.textContent = msg;
    div.className = 'form-message ' + type;
    div.style.display = 'flex';
    setTimeout(() => { div.style.display = 'none'; }, 6000);
}

async function changeOwnPassword(event) {
    event.preventDefault();
    const current = document.getElementById('currentPasswordInput');
    const next = document.getElementById('newPasswordInput');
    const confirm = document.getElementById('confirmPasswordInput');
    const btn = document.getElementById('changePasswordBtn');
    const currentPassword = current ? current.value : '';
    const newPassword = next ? next.value : '';
    const confirmPassword = confirm ? confirm.value : '';

    if (!currentPassword || !newPassword || !confirmPassword) {
        showChangePasswordMessage('❌ Barcha maydonlarni to\'ldiring!', 'error'); return;
    }
    if (newPassword.length < 8) {
        showChangePasswordMessage('❌ Yangi parol kamida 8 ta belgidan iborat bo\'lishi kerak!', 'error'); return;
    }
    if (newPassword !== confirmPassword) {
        showChangePasswordMessage('❌ Yangi parollar bir xil emas!', 'error'); return;
    }
    if (newPassword === currentPassword) {
        showChangePasswordMessage('❌ Yangi parol joriy paroldan farq qilishi kerak!', 'error'); return;
    }

    if (btn) btn.disabled = true;
    try {
        const result = await API.put('/api/auth/change-password', { currentPassword, newPassword });
        if (result && result.success) {
            if (current) current.value = '';
            if (next) next.value = '';
            if (confirm) confirm.value = '';
            showChangePasswordMessage('✅ Parol almashtirildi! Boshqa qurilmalardagi sessiyalar tugatildi.', 'success');
        } else {
            showChangePasswordMessage('❌ ' + ((result && result.message) || 'Parol almashtirilmadi!'), 'error');
        }
    } catch (error) {
        showChangePasswordMessage('❌ ' + ((error && error.message) || 'Server xatosi! Qayta urinib ko\'ring.'), 'error');
    } finally {
        if (btn) btn.disabled = false;
    }
}

function showDeleteMessage(msg, type) {
    const div = document.getElementById('deleteMessage');
    if (!div) { if (type === 'success') showSuccess(msg); else showError(msg); return; }
    div.textContent = msg;
    div.className = 'form-message ' + type;
    div.style.display = 'flex';
    setTimeout(() => { div.style.display = 'none'; }, 5000);
}

// ============================================================
// TOAST
// ============================================================
function showError(msg) {
    const div = document.createElement('div');
    div.style.cssText = `position:fixed;top:20px;right:20px;z-index:99999;padding:14px 18px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;color:#dc2626;max-width:400px;box-shadow:0 10px 40px rgba(0,0,0,0.1);display:flex;align-items:center;gap:10px;font-size:0.85rem;`;
    div.innerHTML = `<i class="fas fa-exclamation-circle"></i><span>${msg}</span><button onclick="this.parentElement.remove()" style="margin-left:auto;background:none;border:none;color:#dc2626;cursor:pointer;font-size:1.1rem;">×</button>`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 5000);
}

function showSuccess(msg) {
    const div = document.createElement('div');
    div.style.cssText = `position:fixed;top:20px;right:20px;z-index:99999;padding:14px 18px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;color:#065f46;max-width:400px;box-shadow:0 10px 40px rgba(0,0,0,0.1);display:flex;align-items:center;gap:10px;font-size:0.85rem;`;
    div.innerHTML = `<i class="fas fa-check-circle"></i><span>${msg}</span><button onclick="this.parentElement.remove()" style="margin-left:auto;background:none;border:none;color:#065f46;cursor:pointer;font-size:1.1rem;">×</button>`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

console.log('✅ settings.js yuklandi (To\'liq tuzatilgan versiya - Brend 18 ta belgi va Loop)');
