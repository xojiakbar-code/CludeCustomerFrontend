// ============================================================
// GROUPS - GURUHLAR CRUD (v9.0 - To'liq)
// ⭐ Theme tugmasi (Theme.bindButtons bilan ikki marta bosilish bartaraf etilgan)
// ⭐ Mobil hamburger menyu (Theme.initSidebar konflikti bartaraf etilgan)
// ⭐ Guruh profil rasmi / GIF / Video yuklash (Kamera + Galareya + Cropper + R2)
// ⭐ Ko'rish (Eye) tugmasi kartalarda va View modalda avatar
// ⭐ Dinamik Turi / Til / Yo'nalish / Tavsif saqlanishi
// ⭐ Telegram Bot (Kanal / Guruh) + Webhook tekshiruvi
// ⭐ Davomat yuborish / Tahrirlash (keyingi darsgacha lock)
// ⭐ "cc delete <guruh nomi>" tasdiqlash modali
// ⭐ Skeleton Loading + Glassmorphism xabar
// ============================================================

// Theme.js dagi eski initSidebar va bindButtons bilan to'qnashmaslik uchun darhol o'chirib qo'yamiz
if (typeof Theme !== 'undefined') {
    Theme.initSidebar = function () {};
    Theme.bindButtons = function () {};
}

// ═══════════════════════════════════════════════════════════
// GLOBAL O'ZGARUVCHILAR
// ═══════════════════════════════════════════════════════════
let allGroups = [];
let allTeachers = [];
let allStudents = [];
let selectedStudents = new Set();
let scheduleRows = [];
let editingGroupId = null;
let viewGroupId = null;
let confirmCallback = null;

// ⭐ TELEGRAM STATE
let currentTelegramData = null;
let telegramVerifyInProgress = false;

// ⭐ GROUP AVATAR STATE
let selectedGroupAvatarFile = null;
let removeGroupAvatarFlag = false;
let currentGroupAvatarUrl = null;
let _groupAvatarPreviewUrl = null;

// ⭐ ATTENDANCE LOCKS
window._attendanceLocks = window._attendanceLocks || {};

// ⭐ DELETE STATE
let _deleteGroupState = {
    groupId: null,
    groupName: null,
    isDeleting: false
};

// ⭐ KUNLAR VA FANLAR
const DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];

const GROUP_SUBJECT_PRESETS = {
    Til: [
        'Ingliz tili',
        'Rus tili',
        'Koreys tili',
        'Nemis tili',
        'Fransuz tili',
        'Arab tili',
        'Turk tili',
        'Yapon tili',
        'Xitoy tili'
    ],
    IT: [
        'Frontend',
        'Backend',
        'Full Stack',
        'Python',
        'JavaScript',
        'Mobile',
        'UI/UX Dizayn',
        'Grafik dizayn',
        '3D Modeling',
        'Kiberxavfsizlik',
        'Kompyuter savodxonligi'
    ]
};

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

function formatDate(date) {
    if (!date) return '-';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '-';
    return formatUzDate(d);
}

function formatDateUz(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;

    const months = [
        'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
        'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'
    ];

    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function getTodayNameUz() {
    const days = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
    return days[new Date().getDay()];
}

function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    const parts = String(timeStr).split(':');
    if (parts.length === 2) return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
    return 0;
}

function getTodayDateStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function isVideoMediaUrl(url) {
    if (!url) return false;
    if (window.AvatarMedia && typeof window.AvatarMedia.isVideoUrl === 'function') {
        return window.AvatarMedia.isVideoUrl(url);
    }
    return /\.(mp4|webm)(\?|#|$)/i.test(String(url).trim());
}

// ⭐ MODAL CHETIGA 2 MARTA BOSILGANDA YOPISH
function setupDoubleClickOverlay(overlayEl, closeCallback) {
    if (!overlayEl) return;

    let clickCount = 0;
    let clickTimer = null;

    overlayEl.onclick = null;

    overlayEl.addEventListener('click', (e) => {
        if (e.target === overlayEl) {
            clickCount++;

            if (clickCount === 1) {
                clickTimer = setTimeout(() => {
                    clickCount = 0;
                }, 2000);
            } else if (clickCount === 2) {
                clearTimeout(clickTimer);
                clickCount = 0;
                closeCallback();
            }
        }
    });
}

// ═══════════════════════════════════════════════════════════
// ⭐ TURI VA YO'NALISH (SUBJECT) DINAMIK BOSHQARUVI
// ═══════════════════════════════════════════════════════════
function updateSubjectField(preselectedSubject = '') {
    const typeEl = document.getElementById('groupType');
    const subjectGroup = document.getElementById('groupSubjectGroup');
    const labelEl = document.getElementById('groupSubjectLabel');
    const selectEl = document.getElementById('groupSubjectSelect');
    const customEl = document.getElementById('groupSubjectCustom');

    if (!typeEl) return;
    const type = typeEl.value || 'Til';

    if (!subjectGroup) return;

    const cleanSubject = String(preselectedSubject || '').trim();

    if (type === 'Til' || type === 'IT') {
        subjectGroup.style.display = 'block';
        if (labelEl) {
            labelEl.innerHTML = type === 'Til'
                ? 'Qaysi til? <span class="required">*</span>'
                : 'Qaysi yo\'nalish? <span class="required">*</span>';
        }

        const presets = GROUP_SUBJECT_PRESETS[type] || [];

        if (selectEl) {
            selectEl.style.display = 'block';
            selectEl.innerHTML =
                `<option value="">Tanlang...</option>` +
                presets.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('') +
                `<option value="__custom__">Boshqa (o'zim yozaman)</option>`;

            if (cleanSubject) {
                if (presets.includes(cleanSubject)) {
                    selectEl.value = cleanSubject;
                    if (customEl) {
                        customEl.style.display = 'none';
                        customEl.value = '';
                    }
                } else {
                    selectEl.value = '__custom__';
                    if (customEl) {
                        customEl.style.display = 'block';
                        customEl.value = cleanSubject;
                        customEl.placeholder = type === 'Til' ? 'Til nomini yozing...' : 'Yo\'nalish nomini yozing...';
                    }
                }
            } else {
                selectEl.value = presets[0] || '';
                if (customEl) {
                    customEl.style.display = 'none';
                    customEl.value = '';
                }
            }
        } else if (customEl) {
            customEl.style.display = 'block';
            customEl.value = cleanSubject;
        }
    } else {
        subjectGroup.style.display = 'block';
        if (labelEl) {
            labelEl.innerHTML = 'Yo\'nalish nomi';
        }
        if (selectEl) {
            selectEl.style.display = 'none';
            selectEl.innerHTML = '<option value="__custom__">Boshqa</option>';
            selectEl.value = '__custom__';
        }
        if (customEl) {
            customEl.style.display = 'block';
            customEl.placeholder = 'Masalan: Matematika, Mental arifmetika...';
            customEl.value = cleanSubject;
        }
    }
}

function handleSubjectSelectChange() {
    const selectEl = document.getElementById('groupSubjectSelect');
    const customEl = document.getElementById('groupSubjectCustom');
    const typeEl = document.getElementById('groupType');

    if (!selectEl || !customEl) return;

    if (selectEl.value === '__custom__' || selectEl.value === 'Boshqa') {
        customEl.style.display = 'block';
        customEl.placeholder = (typeEl?.value === 'Til')
            ? 'Til nomini yozing...'
            : 'Yo\'nalish nomini yozing...';
        customEl.focus();
    } else {
        customEl.style.display = 'none';
        customEl.value = '';
    }
}

function getSelectedSubjectValue() {
    const type = document.getElementById('groupType')?.value || 'Til';
    const selectEl = document.getElementById('groupSubjectSelect');
    const customEl = document.getElementById('groupSubjectCustom');

    if (!selectEl && !customEl) return '';

    if (type === 'Boshqa') {
        return customEl?.value?.trim() || '';
    }

    if (selectEl && selectEl.style.display !== 'none') {
        const val = selectEl.value;
        if (val === '__custom__' || val === 'Boshqa') {
            return customEl?.value?.trim() || '';
        }
        return String(val || '').trim();
    }

    return customEl?.value?.trim() || '';
}

// ═══════════════════════════════════════════════════════════
// ⭐ GURUH AVATAR (KAMERA + GALAREYA + CROPPER + VIDEO/GIF)
// ═══════════════════════════════════════════════════════════
function renderGroupAvatarHtml(group, imgStyle = 'width:100%;height:100%;object-fit:cover;') {
    const initial = escapeHtml((group.name || 'G').charAt(0).toUpperCase());
    if (!group.avatar) {
        return initial;
    }

    const safeUrl = escapeHtml(group.avatar);
    if (isVideoMediaUrl(group.avatar)) {
        return `<video src="${safeUrl}" autoplay loop muted playsinline preload="auto" class="media-loop-video" data-media-loop="video" style="${imgStyle}border-radius:inherit;display:block;"></video>`;
    }

    return `
        <img src="${safeUrl}"
             alt="${escapeHtml(group.name || 'Guruh')}"
             class="media-loop-gif"
             data-media-loop="gif"
             data-gif-src="${safeUrl}"
             style="${imgStyle}border-radius:inherit;display:block;"
             onerror="this.style.display='none'; if (this.nextElementSibling) this.nextElementSibling.style.display='flex';" />
        <span style="display:none;width:100%;height:100%;align-items:center;justify-content:center;">${initial}</span>
    `;
}

function updateGroupAvatarPreview(source, fallbackInitial = 'G') {
    const previewEl = document.getElementById('groupAvatarPreview');
    const removeBtn = document.getElementById('btnGroupAvatarRemove');
    if (!previewEl) return;

    if (_groupAvatarPreviewUrl) {
        try { URL.revokeObjectURL(_groupAvatarPreviewUrl); } catch (e) {}
        _groupAvatarPreviewUrl = null;
    }

    const initial = escapeHtml((fallbackInitial || 'G').charAt(0).toUpperCase());

    if (!source) {
        previewEl.innerHTML = initial;
        if (removeBtn) removeBtn.style.display = 'none';
        return;
    }

    if (typeof Blob !== 'undefined' && source instanceof Blob) {
        const objUrl = URL.createObjectURL(source);
        _groupAvatarPreviewUrl = objUrl;
        const mime = String(source.type || '').toLowerCase();

        if (mime.startsWith('video/')) {
            previewEl.innerHTML = `<video src="${objUrl}" autoplay loop muted playsinline preload="auto" class="media-loop-video" data-media-loop="video" style="width:100%;height:100%;object-fit:cover;display:block;"></video>`;
        } else {
            previewEl.innerHTML = `<img src="${objUrl}" class="media-loop-gif" data-media-loop="gif" data-gif-src="${objUrl}" style="width:100%;height:100%;object-fit:cover;display:block;" alt="Preview" />`;
        }
    } else if (typeof source === 'string') {
        const safeUrl = escapeHtml(source);
        if (isVideoMediaUrl(source)) {
            previewEl.innerHTML = `<video src="${safeUrl}" autoplay loop muted playsinline preload="auto" class="media-loop-video" data-media-loop="video" style="width:100%;height:100%;object-fit:cover;display:block;"></video>`;
        } else {
            previewEl.innerHTML = `
                <img src="${safeUrl}"
                     class="media-loop-gif"
                     data-media-loop="gif"
                     data-gif-src="${safeUrl}"
                     style="width:100%;height:100%;object-fit:cover;display:block;"
                     alt="Guruh rasmi"
                     onerror="this.style.display='none'; if (this.nextElementSibling) this.nextElementSibling.style.display='flex';" />
                <span style="display:none;width:100%;height:100%;align-items:center;justify-content:center;">${initial}</span>
            `;
        }
    }

    if (removeBtn) removeBtn.style.display = 'inline-flex';
    if (window.MediaLoop) MediaLoop.scan(previewEl);
}

function openGroupImageCropper(file, callback) {
    if (typeof Cropper === 'undefined') {
        if (window.AvatarMedia && typeof window.AvatarMedia.crop === 'function') {
            window.AvatarMedia.crop(file, callback);
        } else {
            callback(file);
        }
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        const oldModal = document.getElementById('groupCropperModal');
        if (oldModal) oldModal.remove();

        const cropperModal = document.createElement('div');
        cropperModal.id = 'groupCropperModal';
        cropperModal.className = 'modal-overlay active';
        cropperModal.style.zIndex = '99999';
        cropperModal.innerHTML = `
            <div class="modal-content" style="max-width: 500px; padding: 20px;">
                <div class="modal-header">
                    <h3><i class="fas fa-crop-alt"></i> Rasmni moslashtirish</h3>
                    <button type="button" class="modal-close" id="closeGroupCropper">×</button>
                </div>

                <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 12px;">
                    Rasmni sudrab yoki pastdagi slayder orqali kattalashtirib, kerakli qismini tanlang.
                </p>

                <div style="background: #000; border-radius: 8px; overflow: hidden; margin-bottom: 16px; height: 340px; display: flex; align-items: center; justify-content: center;">
                    <img id="groupImageToCrop" src="${e.target.result}" style="max-width: 100%; max-height: 100%; display: block;" alt="Crop" />
                </div>

                <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px; padding: 0 10px;">
                    <i class="fas fa-search-minus" style="color: var(--text-muted);"></i>
                    <input type="range" id="groupZoomSlider" min="0.1" max="3" step="0.01" value="1"
                           style="flex: 1; accent-color: var(--text-primary); cursor: pointer;" />
                    <i class="fas fa-search-plus" style="color: var(--text-muted);"></i>
                </div>

                <div class="modal-footer" style="display: flex; gap: 10px; justify-content: flex-end; border-top: none; margin-top: 0; padding-top: 0;">
                    <button type="button" class="btn-secondary" id="cancelGroupCrop" style="width: auto; padding: 8px 20px;">Bekor qilish</button>
                    <button type="button" class="btn-primary" id="saveGroupCrop" style="width: auto; padding: 8px 20px;">
                        <i class="fas fa-check"></i> Tasdiqlash
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(cropperModal);

        const image = document.getElementById('groupImageToCrop');
        const zoomSlider = document.getElementById('groupZoomSlider');

        const cropper = new Cropper(image, {
            aspectRatio: 1,
            viewMode: 1,
            dragMode: 'move',
            autoCropArea: 0.85,
            restore: false,
            guides: false,
            center: false,
            highlight: false,
            cropBoxMovable: false,
            cropBoxResizable: false,
            toggleDragModeOnDblclick: false,
            background: false,
            ready() {
                if (zoomSlider && cropper.imageData) {
                    zoomSlider.value = cropper.imageData.ratio || 1;
                }
            },
            zoom(event) {
                if (zoomSlider) zoomSlider.value = event.detail.ratio;
            }
        });

        if (zoomSlider) {
            zoomSlider.addEventListener('input', (ev) => {
                cropper.zoomTo(parseFloat(ev.target.value));
            });
        }

        const closeModal = () => {
            try { cropper.destroy(); } catch (err) {}
            cropperModal.remove();
        };

        document.getElementById('closeGroupCropper')?.addEventListener('click', closeModal);
        document.getElementById('cancelGroupCrop')?.addEventListener('click', closeModal);

        document.getElementById('saveGroupCrop')?.addEventListener('click', () => {
            const canvas = cropper.getCroppedCanvas({ width: 400, height: 400 });
            if (!canvas) {
                closeModal();
                callback(file);
                return;
            }
            canvas.toBlob((blob) => {
                if (!blob) {
                    closeModal();
                    callback(file);
                    return;
                }
                const croppedFile = new File([blob], (file.name || 'group_avatar').replace(/\.[^.]+$/, '') + '.jpg', {
                    type: 'image/jpeg'
                });
                closeModal();
                callback(croppedFile);
            }, 'image/jpeg', 0.9);
        });
    };
    reader.readAsDataURL(file);
}

async function handlePickedGroupAvatarFile(file) {
    if (!file) return;

    if (typeof AvatarUpload !== 'undefined' && typeof AvatarUpload.validateFile === 'function') {
        const valid = await AvatarUpload.validateFile(file);
        if (!valid.ok) {
            showToast(valid.error || 'Fayl noto\'g\'ri!', 'error');
            return;
        }
    }

    const fallbackName = document.getElementById('groupName')?.value?.trim() || 'G';
    const mime = String(file.type || '').toLowerCase();

    if (mime.startsWith('video/') || mime === 'image/gif') {
        selectedGroupAvatarFile = file;
        removeGroupAvatarFlag = false;
        updateGroupAvatarPreview(file, fallbackName);
    } else {
        openGroupImageCropper(file, (croppedFile) => {
            selectedGroupAvatarFile = croppedFile;
            removeGroupAvatarFlag = false;
            updateGroupAvatarPreview(croppedFile, fallbackName);
        });
    }
}

async function uploadGroupAvatarFile(groupId, file) {
    if (!groupId || !file) return { success: false };

    try {
        if (API && typeof API.uploadAvatar === 'function') {
            const res = await API.uploadAvatar('group', groupId, file);
            if (res && (res.success || res.avatar)) return res;
        }

        const token = Auth.getToken();
        const formData = new FormData();
        formData.append('avatar', file);

        const response = await fetch(`${API.baseURL}/api/groups/${groupId}/avatar`, {
            method: 'POST',
            headers: {
                'Authorization': token ? `Bearer ${token}` : ''
            },
            body: formData
        });
        return await response.json();
    } catch (error) {
        console.error('❌ Group avatar upload xatosi:', error);
        return { success: false, message: error.message || 'Rasm yuklashda xatolik!' };
    }
}

async function deleteGroupAvatarFile(groupId) {
    if (!groupId) return { success: false };

    try {
        return await API.delete(`/api/groups/${groupId}/avatar`);
    } catch (error) {
        console.error('❌ Group avatar delete xatosi:', error);
        return { success: false, message: error.message || 'Rasm o\'chirishda xatolik!' };
    }
}

// ═══════════════════════════════════════════════════════════
// ⭐ TELEGRAM INPUT PLACEHOLDER O'ZGARISHI
// ═══════════════════════════════════════════════════════════
function updateTelegramInputPlaceholder() {
    const chatTypeSelect = document.getElementById('groupChatType');
    const input = document.getElementById('groupChannelId');
    const helpText = document.getElementById('chatIdHelpText');

    if (!chatTypeSelect || !input || !helpText) return;

    const chatType = chatTypeSelect.value;

    if (chatType === 'group') {
        input.placeholder = '-1234567890';
        helpText.innerHTML = `<i class="fas fa-info-circle"></i> Guruh ID odatda <code>-</code> bilan boshlanadi. Bot'ni guruhga qo'shib, <strong>admin</strong> qiling!`;
    } else {
        input.placeholder = '-1001234567890';
        helpText.innerHTML = `<i class="fas fa-info-circle"></i> Kanal ID <code>-100</code> bilan boshlanadi. Bot'ni kanalga <strong>admin</strong> qiling!`;
    }
}

// ═══════════════════════════════════════════════════════════
// ⭐ SKELETON LOADING
// ═══════════════════════════════════════════════════════════
function injectGroupsSkeletonStyles() {
    if (document.getElementById('groupsSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'groupsSkeletonStyles';
    // groups.html dagi boshlang'ich skeleton bilan bir xil: real stats
    // kartalari va toolbar joyida qoladi, skeleton kartalar real
    // .groups-grid ichida va real .group-card sinfi bilan chiziladi —
    // ustunlar soni, padding va mobil o'lchamlar avtomatik mos keladi.
    style.textContent = `
        .skeleton-box { background: var(--bg-hover, #2c2c2e); border-radius: 8px; position: relative; overflow: hidden; flex-shrink: 0; }
        .skeleton-box::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent); transform: translateX(-100%); animation: shimmerGroups 1.5s infinite; }
        [data-theme="light"] .skeleton-box::after { background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent); }
        @keyframes shimmerGroups { 100% { transform: translateX(100%); } }
        .skeleton-line { height: 12px; border-radius: 6px; }
        .skeleton-group-card { pointer-events: none; }
        .skeleton-subtitle { display: flex; align-items: center; gap: 8px; }
        .skeleton-stat-lines { display: flex; flex-direction: column; gap: 3px; flex: 1; min-width: 0; }
        .skeleton-stats-loading .stat-value { color: transparent !important; background: var(--bg-hover, #2c2c2e); border-radius: 6px; width: 52px; max-width: 100%; position: relative; overflow: hidden; }
        .skeleton-stats-loading .stat-value::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent); transform: translateX(-100%); animation: shimmerGroups 1.5s infinite; }
        [data-theme="light"] .skeleton-stats-loading .stat-value::after { background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent); }
    `;
    document.head.appendChild(style);
}

function showGroupsSkeleton() {
    injectGroupsSkeletonStyles();
    document.querySelector('.groups-stats')?.classList.add('skeleton-stats-loading');
    const grid = document.getElementById('groupsGrid');
    if (!grid) return;
    // Bo'limlar renderGroupCard bilan bir xil tartibda: header, telegram
    // badge, 3 ta stat, bugungi darslar, footer tugmasi (description
    // ixtiyoriy bo'lgani uchun yo'q).
    const card = `
        <div class="group-card skeleton-group-card" aria-hidden="true">
            <div class="group-card-header">
                <div class="group-avatar skeleton-box"></div>
                <div class="group-header-info">
                    <div class="skeleton-box skeleton-line" style="width:62%;height:18px;margin-bottom:8px;"></div>
                    <div class="skeleton-subtitle"><div class="skeleton-box" style="width:52px;height:20px;border-radius:20px;"></div><div class="skeleton-box skeleton-line" style="width:88px;"></div></div>
                </div>
                <div class="group-actions"><div class="skeleton-box" style="width:30px;height:30px;"></div><div class="skeleton-box" style="width:30px;height:30px;"></div><div class="skeleton-box" style="width:30px;height:30px;"></div></div>
            </div>
            <div class="skeleton-box" style="width:132px;height:30px;border-radius:20px;"></div>
            <div class="group-stats"><div class="group-stat-item"><div class="skeleton-box" style="width:28px;height:28px;"></div><div class="skeleton-stat-lines"><div class="skeleton-box skeleton-line" style="width:36px;height:16px;"></div><div class="skeleton-box skeleton-line" style="width:48px;"></div></div></div><div class="group-stat-item"><div class="skeleton-box" style="width:28px;height:28px;"></div><div class="skeleton-stat-lines"><div class="skeleton-box skeleton-line" style="width:36px;height:16px;"></div><div class="skeleton-box skeleton-line" style="width:48px;"></div></div></div><div class="group-stat-item"><div class="skeleton-box" style="width:28px;height:28px;"></div><div class="skeleton-stat-lines"><div class="skeleton-box skeleton-line" style="width:36px;height:16px;"></div><div class="skeleton-box skeleton-line" style="width:48px;"></div></div></div></div>
            <div class="group-lessons-section"><div class="skeleton-box skeleton-line" style="width:64px;height:16px;"></div><div class="skeleton-box" style="width:118px;height:24px;border-radius:12px;"></div></div>
            <div class="group-footer"><div class="skeleton-box" style="flex:1;height:37px;"></div></div>
        </div>
    `;
    grid.innerHTML = card.repeat(4);
}

function hideGroupsSkeleton() {
    // Kartalarni renderGroups almashtiradi; bu yerda faqat stat
    // qiymatlari ochiladi.
    document.querySelector('.groups-stats')?.classList.remove('skeleton-stats-loading');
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
// LOADING OVERLAY
// ═══════════════════════════════════════════════════════════
function showLoadingOverlay(text = 'Yuklanmoqda...') {
    let overlay = document.getElementById('groupsLoadingOverlay');
    if (overlay) overlay.remove();

    overlay = document.createElement('div');
    overlay.id = 'groupsLoadingOverlay';
    overlay.style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.5); backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center;
        z-index: 999999; padding: 20px;
    `;
    overlay.innerHTML = `
        <div style="background: var(--bg-card); border-radius: 20px; padding: 32px 40px;
                    display: flex; flex-direction: column; align-items: center; gap: 16px;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.3); border: 1px solid var(--border-color);">
            <div style="width: 48px; height: 48px; border: 4px solid var(--border-color);
                        border-top-color: var(--text-primary); border-radius: 50%;
                        animation: groupsSpin 0.8s linear infinite;"></div>
            <p style="font-size: 0.9rem; font-weight: 600; color: var(--text-primary); margin: 0;
                      font-family: 'Inter', sans-serif;">${escapeHtml(text)}</p>
        </div>
    `;
    document.body.appendChild(overlay);

    if (!document.getElementById('groupsSpinStyle')) {
        const style = document.createElement('style');
        style.id = 'groupsSpinStyle';
        style.textContent = `@keyframes groupsSpin { to { transform: rotate(360deg); } }`;
        document.head.appendChild(style);
    }
}

function hideLoadingOverlay() {
    const overlay = document.getElementById('groupsLoadingOverlay');
    if (overlay) overlay.remove();
}

// ═══════════════════════════════════════════════════════════
// SIDEBAR (TO'G'RI ISHLAYDIGAN MOBIL MENYU)
// ═══════════════════════════════════════════════════════════
function initSidebar() {
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');

    if (!menuToggle || !sidebar) return;

    const newToggle = menuToggle.cloneNode(true);
    menuToggle.parentNode.replaceChild(newToggle, menuToggle);

    let activeOverlay = overlay;
    if (overlay) {
        const newOverlay = overlay.cloneNode(true);
        overlay.parentNode.replaceChild(newOverlay, overlay);
        activeOverlay = newOverlay;
    }

    function openSidebar() {
        sidebar.classList.add('open');
        if (activeOverlay) activeOverlay.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    function closeSidebar() {
        sidebar.classList.remove('open');
        if (activeOverlay) activeOverlay.classList.remove('show');
        document.body.style.overflow = '';
    }

    newToggle.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (sidebar.classList.contains('open')) closeSidebar();
        else openSidebar();
    });

    if (activeOverlay) {
        activeOverlay.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            closeSidebar();
        });
    }

    sidebar.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function () {
            if (window.innerWidth <= 768) {
                setTimeout(closeSidebar, 100);
            }
        });
    });

    document.addEventListener('click', function (e) {
        if (window.innerWidth > 768) return;
        if (!sidebar.classList.contains('open')) return;
        const isInsideSidebar = sidebar.contains(e.target);
        const isToggle = newToggle.contains(e.target);
        if (!isInsideSidebar && !isToggle) closeSidebar();
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && sidebar.classList.contains('open')) {
            closeSidebar();
        }
    });

    window.addEventListener('resize', function () {
        if (window.innerWidth > 768 && sidebar.classList.contains('open')) {
            closeSidebar();
        }
    });

    if (window.innerWidth <= 768) {
        closeSidebar();
    }
}

// ═══════════════════════════════════════════════════════════
// THEME TOGGLE (Theme.js bilan to'liq mos — ikki marta bosilmaydi)
// ═══════════════════════════════════════════════════════════
function initThemeToggle() {
    const btn = document.getElementById('themeToggleHeader');
    if (!btn) return;

    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);

    const html = document.documentElement;

    function updateIcons(theme) {
        if (typeof Theme !== 'undefined' && typeof Theme.updateToggleIcons === 'function') {
            Theme.updateToggleIcons();
            return;
        }
        const isDark = theme === 'dark';
        const moon = newBtn.querySelector('.moon-icon');
        const sun = newBtn.querySelector('.sun-icon');
        if (moon) moon.style.setProperty('display', isDark ? 'none' : 'block', 'important');
        if (sun) sun.style.setProperty('display', isDark ? 'block' : 'none', 'important');
    }

    const saved = localStorage.getItem('theme') || 'dark';
    if (typeof Theme !== 'undefined' && typeof Theme.applyTheme === 'function') {
        Theme.applyTheme(saved);
    } else {
        html.setAttribute('data-theme', saved);
        html.style.colorScheme = saved;
        updateIcons(saved);
    }

    newBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (typeof Theme !== 'undefined' && typeof Theme.toggle === 'function') {
            Theme.toggle();
        } else {
            const cur = html.getAttribute('data-theme') || 'dark';
            const next = cur === 'dark' ? 'light' : 'dark';
            html.setAttribute('data-theme', next);
            html.style.colorScheme = next;
            localStorage.setItem('theme', next);
            updateIcons(next);
        }
    });
}

// ═══════════════════════════════════════════════════════════
// DOMContentLoaded
// ═══════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Guruhlar sahifasi yuklanmoqda (v9.0)...');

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

    initSidebar();
    initThemeToggle();
    showGroupsSkeleton();
    setupListeners();

    await loadAllData();

    hideGroupsSkeleton();
    showGlassToast('Guruhlar yuklandi');

    const params = new URLSearchParams(window.location.search);
    const groupId = params.get('id');
    if (groupId) {
        openViewModal(groupId);
        window.history.replaceState({}, '', 'groups.html');
    }

    const editId = params.get('edit');
    if (editId) {
        openEditModal(editId);
        window.history.replaceState({}, '', 'groups.html');
    }

    console.log('✅ Guruhlar sahifasi yuklandi');
});

// ═══════════════════════════════════════════════════════════
// MA'LUMOTLARNI YUKLASH
// ═══════════════════════════════════════════════════════════
async function loadAllData() {
    const _seq = (loadAllData._seq = (loadAllData._seq || 0) + 1);
    try {
        const [groupsRes, teachersRes, studentsRes] = await Promise.all([
            API.getGroups(),
            API.getTeachers(),
            API.getStudents()
        ]);

        allGroups = (groupsRes && groupsRes.success ? groupsRes.data : []) || [];
        allTeachers = (teachersRes && teachersRes.success ? teachersRes.data : []) || [];
        allStudents = (studentsRes && studentsRes.success ? studentsRes.data : []) || [];

        console.log(`✅ Guruhlar: ${allGroups.length}, Ustozlar: ${allTeachers.length}, O'quvchilar: ${allStudents.length}`);

        if (_seq !== loadAllData._seq) return; // eski yuklash yangi ro'yxatni bosmasin
        updateStats();
        renderGroups();
        populateTeachersFilter();
        populateTeachersSelect();
        // Locklar renderni bloklamasin: fon rejimida yuklab qayta chizamiz
        loadAttendanceLocks().then(() => { if (_seq === loadAllData._seq) renderGroups(); });
    } catch (error) {
        console.error('❌ Yuklash xatosi:', error);
        showToast('❌ Tarmoq xatosi: ' + (error.message || error), 'error');
        updateStats();
        renderGroups();
    }
}

// ═══════════════════════════════════════════════════════════
// ATTENDANCE LOCKS NI YUKLASH
// ═══════════════════════════════════════════════════════════
async function loadAttendanceLocks() {
    try {
        window._attendanceLocks = {};
        const todayDate = getTodayDateStr();
        const token = Auth.getToken();

        await Promise.all(allGroups.map(async (group) => {
            try {
                const response = await fetch(
                    `${API.baseURL}/api/groups/${group._id}/attendance/lock-status?date=${todayDate}`,
                    {
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                        }
                    }
                );
                const data = await response.json();
                if (data.success && data.locked) {
                    if (!window._attendanceLocks[group._id]) {
                        window._attendanceLocks[group._id] = {};
                    }
                    window._attendanceLocks[group._id][todayDate] = data.lock;
                }
            } catch (e) {
                // Silent fail
            }
        }));

        console.log('📊 Attendance locks yuklandi:', Object.keys(window._attendanceLocks).length);
    } catch (error) {
        console.error('❌ Lock yuklash xatosi:', error);
        window._attendanceLocks = {};
    }
}

// ═══════════════════════════════════════════════════════════
// STATISTIKA
// ═══════════════════════════════════════════════════════════
function updateStats() {
    const totalGroups = allGroups.length;
    const totalStudents = allGroups.reduce((sum, g) => sum + (g.studentCount || 0), 0);
    const teachersSet = new Set();
    allGroups.forEach(g => {
        if (g.teacherId) teachersSet.add(String(g.teacherId));
    });
    const activeGroups = allGroups.filter(g => g.status === 'active').length;

    const el1 = document.getElementById('totalGroups');
    const el2 = document.getElementById('totalStudents');
    const el3 = document.getElementById('totalTeachers');
    const el4 = document.getElementById('activeGroups');

    if (el1) el1.textContent = totalGroups;
    if (el2) el2.textContent = totalStudents;
    if (el3) el3.textContent = teachersSet.size;
    if (el4) el4.textContent = activeGroups;
}

// ═══════════════════════════════════════════════════════════
// TEACHERS FILTER & SELECT
// ═══════════════════════════════════════════════════════════
function populateTeachersFilter() {
    const select = document.getElementById('groupsTeacherFilter');
    if (!select) return;
    const current = select.value;
    select.innerHTML = '<option value="all">Barcha ustozlar</option>' +
        allTeachers.map(t => `<option value="${t._id}">${escapeHtml(t.fullName)}</option>`).join('');
    if (current) select.value = current;
}

function populateTeachersSelect() {
    const select = document.getElementById('groupTeacher');
    if (!select) return;
    const current = select.value;
    select.innerHTML = '<option value="">Ustoz tanlanmagan</option>' +
        allTeachers.map(t => `<option value="${t._id}">${escapeHtml(t.fullName)}${t.subject ? ` — ${escapeHtml(t.subject)}` : ''}</option>`).join('');
    if (current) select.value = current;
}

// ═══════════════════════════════════════════════════════════
// GURUHLARNI RENDER QILISH
// ═══════════════════════════════════════════════════════════
function renderGroups() {
    const container = document.getElementById('groupsGrid');
    if (!container) return;

    const search = (document.getElementById('groupsSearchInput')?.value || '').toLowerCase();
    const status = document.getElementById('groupsStatusFilter')?.value || 'all';
    const teacherId = document.getElementById('groupsTeacherFilter')?.value || 'all';

    let filtered = allGroups.slice();

    if (search) {
        filtered = filtered.filter(g =>
            (g.name || '').toLowerCase().includes(search) ||
            (g.teacherName || '').toLowerCase().includes(search) ||
            (g.description || '').toLowerCase().includes(search) ||
            (g.subject || '').toLowerCase().includes(search) ||
            (g.type || '').toLowerCase().includes(search)
        );
    }

    if (status !== 'all') {
        filtered = filtered.filter(g => g.status === status);
    }

    if (teacherId !== 'all') {
        filtered = filtered.filter(g => String(g.teacherId) === String(teacherId));
    }

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="groups-empty">
                <div class="empty-icon">
                    <i class="fas fa-users-cog"></i>
                </div>
                <h3>${allGroups.length === 0 ? 'Hozircha guruhlar yo\'q' : 'Guruh topilmadi'}</h3>
                <p>${allGroups.length === 0 ? 'Birinchi guruhni qo\'shing va o\'quvchilarni biriktiring' : 'Filtrlarni o\'zgartirib ko\'ring'}</p>
                ${allGroups.length === 0 ? `
                    <button class="btn-primary" onclick="openCreateModal()">
                        <i class="fas fa-plus"></i> Guruh qo'shish
                    </button>
                ` : ''}
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(group => renderGroupCard(group)).join('');

    if (window.MediaLoop) {
        MediaLoop.scan(container);
    }
}

// ═══════════════════════════════════════════════════════════
// GURUH KARTASI
// ═══════════════════════════════════════════════════════════
function renderGroupCard(group) {
    const total = group.studentCount || 0;
    const todayName = getTodayNameUz();

    const todayLessons = (group.schedule || []).filter(l => l.day === todayName);

    let lessonsHtml = '';
    if (todayLessons.length > 0) {
        lessonsHtml = todayLessons.map(l =>
            `<span class="group-lesson-chip">
                <i class="fas fa-clock"></i>
                ${escapeHtml(l.startTime)}-${escapeHtml(l.endTime)}
                ${l.room ? ` • ${escapeHtml(l.room)}` : ''}
            </span>`
        ).join('');
    } else {
        lessonsHtml = `<span class="group-lesson-empty">Bugun dars yo'q</span>`;
    }

    const statusClass = group.status === 'active' ? 'active' : 'inactive';
    const statusLabel = group.status === 'active' ? 'Faol' : 'Nofaol';

    const hasTelegram = group.telegram?.botToken && group.telegram?.channelId;
    const isVerified = group.telegram?.verified === true;
    const chatTypeLabel = group.telegram?.chatType === 'group' ? 'Guruh' : 'Kanal';

    let telegramBadge = '';
    if (hasTelegram && isVerified) {
        telegramBadge = `
            <div class="group-telegram-badge verified" title="Chat turi: ${chatTypeLabel}">
                <i class="fab fa-telegram"></i>
                <span>@${escapeHtml(group.telegram.botUsername || 'bot')}</span>
                <i class="fas fa-check-circle"></i>
            </div>
        `;
    } else if (hasTelegram && !isVerified) {
        telegramBadge = `
            <div class="group-telegram-badge warning">
                <i class="fab fa-telegram"></i>
                <span>Tekshirilmagan</span>
                <i class="fas fa-exclamation-circle"></i>
            </div>
        `;
    } else {
        telegramBadge = `
            <div class="group-telegram-badge not-set">
                <i class="fab fa-telegram"></i>
                <span>Bot yo'q</span>
            </div>
        `;
    }

    const todayDate = getTodayDateStr();
    const lockStatus = window._attendanceLocks?.[group._id]?.[todayDate] || null;
    const isLocked = !!lockStatus;
    const lockInfo = lockStatus && typeof attLockInfo === 'function' ? attLockInfo(lockStatus) : null;
    const canEditLock = !lockInfo || lockInfo.canEdit;

    let actionButton = '';
    if (hasTelegram && isVerified) {
        if (isLocked && canEditLock) {
            actionButton = `
                <button type="button" class="btn-group-edit"
                        onclick="event.stopPropagation(); handleEditAttendance('${group._id}')"
                        title="Telegramdan xabarni o'chirish va qayta tahrirlash${lockInfo && lockInfo.remainingText ? ' (' + lockInfo.remainingText + ' qoldi)' : ''}"
                        style="flex: 1;">
                    <i class="fas fa-edit"></i>
                    <span>Tahrirlash${lockInfo && lockInfo.remainingText ? ' · ' + lockInfo.remainingText : ''}</span>
                </button>
            `;
        } else if (isLocked) {
            actionButton = `
                <button type="button" class="btn-group-edit" disabled
                        title="Keyingi dars vaqti o'tgan — davomat to'liq muzlagan"
                        style="flex: 1; opacity: .6; cursor: not-allowed;">
                    <i class="fas fa-lock"></i>
                    <span>To'liq muzlagan</span>
                </button>
            `;
        } else {
            actionButton = `
                <button type="button" class="btn-group-send"
                        onclick="event.stopPropagation(); handleSendAttendance('${group._id}')"
                        title="Davomatni Telegramga yuborish"
                        style="flex: 1;">
                    <i class="fas fa-paper-plane"></i>
                    <span>Yuborish</span>
                </button>
            `;
        }
    } else {
        // Guruh boti yo'q bo'lsa ham asosiy bot (Sozlamalar > Telegram)
        // orqali yuboriladi — tugma doim ko'rinadi
        actionButton = `
            <button type="button" class="btn-group-send"
                    onclick="event.stopPropagation(); handleSendAttendance('${group._id}')"
                    title="Davomatni Telegramga yuborish (asosiy bot orqali)"
                    style="flex: 1;">
                <i class="fab fa-telegram-plane"></i>
                <span>Telegramga yuborish</span>
            </button>
        `;
    }

    const subjectMeta = group.subject
        ? `<span class="group-teacher"><i class="fas fa-book-open"></i> ${escapeHtml(group.subject)}</span>`
        : '';

    return `
        <div class="group-card ${group.status === 'inactive' ? 'inactive' : ''}" data-group-id="${group._id}">
            <div class="group-card-header">
                <div class="group-avatar" style="overflow:hidden;">
                    ${renderGroupAvatarHtml(group)}
                </div>
                <div class="group-header-info">
                    <div class="group-name" title="${escapeHtml(group.name)}">
                        ${escapeHtml(group.name)}
                    </div>
                    <div class="group-subtitle">
                        <span class="status-badge ${statusClass}">
                            ${statusLabel}
                        </span>
                        ${subjectMeta}
                        ${group.teacherName ? `
                            <span class="group-teacher">
                                <i class="fas fa-chalkboard-teacher"></i>
                                ${escapeHtml(group.teacherName)}
                            </span>
                        ` : `
                            <span class="group-teacher no-teacher">
                                <i class="fas fa-exclamation-circle"></i>
                                Ustoz yo'q
                            </span>
                        `}
                    </div>
                </div>
                <div class="group-actions">
                    <button type="button" class="btn-icon-sm view" onclick="event.stopPropagation(); openViewModal('${group._id}')" title="Ko'rish">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button type="button" class="btn-icon-sm edit" onclick="event.stopPropagation(); openEditModal('${group._id}')" title="Tahrirlash">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button type="button" class="btn-icon-sm delete" onclick="event.stopPropagation(); confirmDeleteGroup('${group._id}', '${escapeHtml(group.name)}')" title="O'chirish">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>

            ${group.description ? `
                <div class="group-description">
                    ${escapeHtml(group.description)}
                </div>
            ` : ''}

            ${telegramBadge}

            <div class="group-stats">
                <div class="group-stat-item">
                    <div class="stat-icon-small blue">
                        <i class="fas fa-graduation-cap"></i>
                    </div>
                    <div class="stat-content">
                        <div class="stat-number">${total}</div>
                        <div class="stat-text">O'quvchi</div>
                    </div>
                </div>
                <div class="group-stat-item">
                    <div class="stat-icon-small green">
                        <i class="fas fa-key"></i>
                    </div>
                    <div class="stat-content">
                        <div class="stat-number">${group.password ? '✓' : '—'}</div>
                        <div class="stat-text">Parol</div>
                    </div>
                </div>
                <div class="group-stat-item">
                    <div class="stat-icon-small purple">
                        <i class="fas fa-calendar-alt"></i>
                    </div>
                    <div class="stat-content">
                        <div class="stat-number">${(group.schedule || []).length}</div>
                        <div class="stat-text">Dars</div>
                    </div>
                </div>
            </div>

            <div class="group-lessons-section">
                <div class="lessons-label">
                    <i class="fas fa-clock"></i> Bugun:
                </div>
                <div class="lessons-chips">
                    ${lessonsHtml}
                </div>
            </div>

            <div class="group-footer">
                ${actionButton}
            </div>
        </div>
    `;
}

// ═══════════════════════════════════════════════════════════
// TELEGRAMGA YUBORISH
// ═══════════════════════════════════════════════════════════
async function handleSendAttendance(groupId) {
    const group = allGroups.find(g => String(g._id) === String(groupId));
    if (!group) {
        showToast('Guruh topilmadi!', 'error');
        return;
    }

    const todayDate = getTodayDateStr();
    const chatTypeLabel = group.telegram?.chatType === 'group' ? 'Guruh' : 'Kanal';

    const confirmed = await appConfirm(
        `📤 "${group.name}" guruhining bugungi davomatini Telegramga yuborishni tasdiqlaysizmi?\n\n` +
        `📅 Sana: ${formatDateUz(todayDate)}\n` +
        `📢 ${chatTypeLabel}: @${group.telegram?.botUsername || 'bot'}\n` +
        `👥 O'quvchilarga shaxsiy xabar yuboriladi\n` +
        `👨‍🏫 O'qituvchiga shaxsiy xabar yuboriladi\n\n` +
        `⚠️ Yuborilgach davomat muzlaydi. Tahrirlash faqat keyingi darsgacha mumkin, keyin to'liq muzlaydi.`
    );

    if (!confirmed) return;

    showLoadingOverlay('Yuborilmoqda...');

    try {
        const token = Auth.getToken();
        const response = await fetch(`${API.baseURL}/api/groups/${groupId}/attendance/send`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ date: todayDate })
        });

        const data = await response.json();
        hideLoadingOverlay();

        if (data.success) {
            const r = data.result || {};
            let msg = '✅ Davomat Telegramga yuborildi!\n\n';
            msg += `📢 ${chatTypeLabel}: ${r.channel?.sent ? '✅' : '❌'}\n`;
            msg += `👥 O'quvchilar: ${r.students?.sent || 0} yuborildi`;
            if (r.students?.failed > 0) msg += `, ${r.students.failed} xato`;
            if (r.students?.skipped > 0) msg += `, ${r.students.skipped} o'tkazildi`;
            msg += `\n`;
            msg += `👨‍🏫 O'qituvchi: ${r.teacher?.sent ? '✅' : '❌'}`;

            showToast(msg, 'success');

            if (!window._attendanceLocks[groupId]) {
                window._attendanceLocks[groupId] = {};
            }
            window._attendanceLocks[groupId][todayDate] = data.lock || {
                lockedAt: new Date().toISOString(),
                lockType: 'students'
            };

            await loadAllData();
        } else {
            showToast('❌ ' + (data.message || 'Yuborishda xatolik!') + ((data.error && !(data.message||'').includes(data.error)) ? ` (${data.error})` : '') + ((data.result?.channel?.error && !(data.message||'').includes(data.result.channel.error)) ? `\nKanal: ${data.result.channel.error}` : ''), 'error');
        }
    } catch (error) {
        hideLoadingOverlay();
        console.error('❌ Send xatosi:', error);
        showToast('Tarmoq xatosi!', 'error');
    }
}

// ═══════════════════════════════════════════════════════════
// DAVOMATNI TAHRIRLASH (UNLOCK)
// ═══════════════════════════════════════════════════════════
async function handleEditAttendance(groupId) {
    const group = allGroups.find(g => String(g._id) === String(groupId));
    if (!group) {
        showToast('Guruh topilmadi!', 'error');
        return;
    }

    const todayDate = getTodayDateStr();
    const chatTypeLabel = group.telegram?.chatType === 'group' ? 'Guruh' : 'Kanal';

    const lock = window._attendanceLocks?.[groupId]?.[todayDate];
    const lockInfo = lock && typeof attLockInfo === 'function' ? attLockInfo(lock) : null;
    if (lockInfo && lockInfo.expired) {
        showToast('Keyingi dars vaqti o\'tgan. Davomat to\'liq muzlagan, tahrirlash mumkin emas!', 'error');
        await loadAllData();
        return;
    }

    const confirmed = await appConfirm(
        `⚠️ Tahrirlash uchun quyidagi xabarlar Telegramdan o'chiriladi:\n\n` +
        `📢 ${chatTypeLabel} xabari\n` +
        `👥 O'quvchilarning shaxsiy xabarlari\n` +
        `👨‍🏫 O'qituvchining shaxsiy xabari\n\n` +
        `Davomatni tahrirlab qayta yuborish faqat keyingi darsgacha${lockInfo && lockInfo.deadlineText ? ' (' + lockInfo.deadlineText + ' gacha)' : ''} mumkin. ` +
        `Keyingi dars boshlangach davomat to'liq muzlaydi va Tahrirlash tugmasi yo'qoladi.` +
        (lockInfo && lockInfo.remainingText ? `\n⏳ Qolgan vaqt: ${lockInfo.remainingText}.` : '') +
        `\n\nDavom etishni tasdiqlaysizmi?`
    );

    if (!confirmed) return;

    showLoadingOverlay('Xabarlar o\'chirilmoqda...');

    try {
        const token = Auth.getToken();
        const response = await fetch(`${API.baseURL}/api/attendances/unlock`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                date: todayDate,
                lockType: 'students',
                groupId: groupId
            })
        });

        const data = await response.json();
        hideLoadingOverlay();

        if (data.success) {
            let msg = '✅ Tahrirlash uchun ochildi!\n\n';
            const details = [];
            if (data.groupMessageDeleted) details.push(`📢 ${chatTypeLabel} xabari o'chirildi`);
            if (data.personalMessagesDeleted > 0) details.push(`👥 ${data.personalMessagesDeleted} ta o'quvchi xabari o'chirildi`);
            if (data.teacherMessageDeleted) details.push('👨‍🏫 O\'qituvchi xabari o\'chirildi');
            if (details.length > 0) msg += details.join('\n');

            showToast(msg, 'success');

            if (window._attendanceLocks?.[groupId]?.[todayDate]) {
                delete window._attendanceLocks[groupId][todayDate];
            }

            await loadAllData();
        } else {
            showToast(data.message || 'Xatolik!', 'error');
        }
    } catch (error) {
        hideLoadingOverlay();
        console.error('❌ Edit xatosi:', error);
        showToast('Tarmoq xatosi!', 'error');
    }
}

// ═══════════════════════════════════════════════════════════
// MODAL — YARATISH
// ═══════════════════════════════════════════════════════════
function openCreateModal() {
    editingGroupId = null;
    selectedGroupAvatarFile = null;
    removeGroupAvatarFlag = false;
    currentGroupAvatarUrl = null;

    const modalTitle = document.getElementById('groupModalTitle');
    if (modalTitle) modalTitle.innerHTML = '<i class="fas fa-plus"></i> Yangi guruh';

    const form = document.getElementById('groupForm');
    if (form) form.reset();

    if (document.getElementById('groupName')) document.getElementById('groupName').value = '';
    if (document.getElementById('groupType')) document.getElementById('groupType').value = 'Til';
    if (document.getElementById('groupDescription')) document.getElementById('groupDescription').value = '';
    if (document.getElementById('groupPassword')) document.getElementById('groupPassword').value = '';
    if (document.getElementById('groupTeacher')) document.getElementById('groupTeacher').value = '';
    if (document.getElementById('groupStatus')) document.getElementById('groupStatus').value = 'active';

    updateSubjectField('');
    updateGroupAvatarPreview(null, 'G');
    resetTelegramSection();

    scheduleRows = [];
    renderScheduleRows();

    selectedStudents.clear();
    updateSelectedCount();
    renderStudentsList();

    document.getElementById('groupModal')?.classList.add('active');
}

// ═══════════════════════════════════════════════════════════
// MODAL — TAHRIRLASH
// ═══════════════════════════════════════════════════════════

function showGroupLoadingModal(title) {
    document.querySelectorAll('.group-loading-modal').forEach(m => m.remove());
    const m = document.createElement('div');
    m.className = 'modal-overlay active group-loading-modal';
    m.innerHTML = `<div class="modal-content" style="max-width:720px;"><div class="modal-header"><h3><i class="fas fa-spinner fa-spin"></i> ${title}</h3><button type="button" class="modal-close" onclick="this.closest('.modal-overlay').remove()">×</button></div><div class="modal-body" aria-busy="true">${'<div class="skeleton-box skeleton-line" style="height:42px;margin-bottom:14px;"></div>'.repeat(6)}<p style="text-align:center;color:var(--text-muted);">Yuklanmoqda...</p></div></div>`;
    document.body.appendChild(m);
    return m;
}
function withGroupTimeout(promise, ms = 15000) {
    return Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}

async function openEditModal(groupId) {
    const loadingModal = showGroupLoadingModal('Guruhni tahrirlash');
    try {
        const res = await withGroupTimeout(API.getGroup(groupId));
        if (!document.body.contains(loadingModal)) return;
        if (!res.success) {
            showToast(res.message || 'Guruh topilmadi!', 'error');
            return;
        }

        const group = res.data;
        editingGroupId = groupId;
        selectedGroupAvatarFile = null;
        removeGroupAvatarFlag = false;
        currentGroupAvatarUrl = group.avatar || null;

        const modalTitle = document.getElementById('groupModalTitle');
        if (modalTitle) modalTitle.innerHTML = '<i class="fas fa-edit"></i> Guruhni tahrirlash';

        if (document.getElementById('groupName')) document.getElementById('groupName').value = group.name || '';
        if (document.getElementById('groupType')) document.getElementById('groupType').value = group.type || 'Til';
        if (document.getElementById('groupDescription')) document.getElementById('groupDescription').value = group.description || '';
        if (document.getElementById('groupPassword')) document.getElementById('groupPassword').value = group.password || '';
        if (document.getElementById('groupTeacher')) document.getElementById('groupTeacher').value = group.teacherId || '';
        if (document.getElementById('groupStatus')) document.getElementById('groupStatus').value = group.status || 'active';

        updateSubjectField(group.subject || '');
        updateGroupAvatarPreview(currentGroupAvatarUrl, group.name || 'G');
        loadTelegramDataIntoModal(group.telegram);

        scheduleRows = (group.schedule || []).map(l => ({
            day: l.day || 'Dushanba',
            startTime: l.startTime || '09:00',
            endTime: l.endTime || '10:00',
            room: l.room || ''
        }));
        renderScheduleRows();

        selectedStudents.clear();
        (group.students || []).forEach(sid => {
            selectedStudents.add(String(sid));
        });
        updateSelectedCount();
        renderStudentsList();

        document.getElementById('groupModal')?.classList.add('active');

        if (group.telegram?.botToken && group.telegram?.verified) {
            setTimeout(() => checkWebhookStatus(groupId), 500);
        }
    } catch (error) {
        if (document.body.contains(loadingModal)) showToast('Tarmoq xatosi!', 'error');
        console.error('❌ Edit xatosi:', error);
    } finally {
        loadingModal.remove();
    }
}

// ═══════════════════════════════════════════════════════════
// TELEGRAM SEKSIYASI
// ═══════════════════════════════════════════════════════════
function resetTelegramSection() {
    const botTokenInput = document.getElementById('groupBotToken');
    const channelIdInput = document.getElementById('groupChannelId');
    const chatTypeSelect = document.getElementById('groupChatType');
    const statusBadge = document.getElementById('telegramStatusBadge');
    const verifyStatus = document.getElementById('telegramVerifyStatus');
    const successBox = document.getElementById('telegramSuccessBox');
    const deleteBtn = document.getElementById('deleteTelegramBtn');

    if (botTokenInput) {
        botTokenInput.value = '';
        botTokenInput.type = 'text';
    }
    if (channelIdInput) channelIdInput.value = '';
    if (chatTypeSelect) {
        chatTypeSelect.value = 'channel';
        updateTelegramInputPlaceholder();
    }
    if (statusBadge) {
        statusBadge.className = 'telegram-status-badge not-set';
        statusBadge.innerHTML = '<i class="fas fa-circle"></i> Sozlanmagan';
    }
    if (verifyStatus) verifyStatus.style.display = 'none';
    if (successBox) successBox.style.display = 'none';
    if (deleteBtn) deleteBtn.style.display = 'none';

    const toggleBtn = document.getElementById('toggleBotTokenBtn');
    if (toggleBtn) {
        const icon = toggleBtn.querySelector('i');
        if (icon) icon.className = 'fas fa-eye';
    }

    currentTelegramData = null;
}

function loadTelegramDataIntoModal(telegram) {
    resetTelegramSection();

    if (!telegram || !telegram.botToken) {
        return;
    }

    currentTelegramData = telegram;

    const botTokenInput = document.getElementById('groupBotToken');
    const channelIdInput = document.getElementById('groupChannelId');
    const chatTypeSelect = document.getElementById('groupChatType');

    if (chatTypeSelect && telegram.chatType) {
        chatTypeSelect.value = telegram.chatType;
        updateTelegramInputPlaceholder();
    }

    if (botTokenInput && telegram.botToken) {
        const token = telegram.botToken;
        const parts = token.split(':');
        if (parts.length === 2) {
            botTokenInput.value = `${parts[0].slice(0, 6)}...${parts[1].slice(-4)}`;
        } else {
            botTokenInput.value = token.slice(0, 8) + '...';
        }
    }

    if (channelIdInput) {
        channelIdInput.value = telegram.channelId || '';
    }

    updateTelegramStatusBadge(telegram);

    if (telegram.verified) {
        showTelegramSuccess({
            botName: telegram.botName || 'Bot',
            botUsername: telegram.botUsername || 'bot',
            channelTitle: telegram.channelTitle || 'Kanal',
            canPost: telegram.permissions?.canPostMessages !== false,
            canDelete: telegram.permissions?.canDeleteMessages !== false
        });
    }

    const deleteBtn = document.getElementById('deleteTelegramBtn');
    if (deleteBtn) deleteBtn.style.display = 'inline-flex';
}

function updateTelegramStatusBadge(telegram) {
    const badge = document.getElementById('telegramStatusBadge');
    if (!badge) return;

    if (!telegram || !telegram.botToken) {
        badge.className = 'telegram-status-badge not-set';
        badge.innerHTML = '<i class="fas fa-circle"></i> Sozlanmagan';
        return;
    }

    if (!telegram.verified) {
        badge.className = 'telegram-status-badge warning';
        badge.innerHTML = '<i class="fas fa-exclamation-circle"></i> Tekshirilmagan';
        return;
    }

    badge.className = 'telegram-status-badge verified';
    badge.innerHTML = '<i class="fas fa-check-circle"></i> Ulangan';
}

function showTelegramSuccess({ botName, botUsername, channelTitle, canPost, canDelete }) {
    const successBox = document.getElementById('telegramSuccessBox');
    const verifyStatus = document.getElementById('telegramVerifyStatus');
    const verifiedBotName = document.getElementById('verifiedBotName');
    const verifiedChannelTitle = document.getElementById('verifiedChannelTitle');
    const permPost = document.getElementById('permPost');
    const permDelete = document.getElementById('permDelete');

    if (verifyStatus) verifyStatus.style.display = 'none';
    if (successBox) successBox.style.display = 'block';

    if (verifiedBotName) verifiedBotName.textContent = `@${botUsername}`;
    if (verifiedChannelTitle) verifiedChannelTitle.textContent = channelTitle;

    if (permPost) permPost.style.color = canPost ? '#34c759' : '#ff3b30';
    if (permDelete) permDelete.style.color = canDelete ? '#34c759' : '#ff3b30';

    updateTelegramStatusBadge({ botToken: 'set', verified: true });

    const deleteBtn = document.getElementById('deleteTelegramBtn');
    if (deleteBtn) deleteBtn.style.display = 'inline-flex';
}

function showTelegramVerifyStatus(type, message) {
    const statusEl = document.getElementById('telegramVerifyStatus');
    const iconEl = document.getElementById('telegramVerifyIcon');
    const textEl = document.getElementById('telegramVerifyText');
    const successBox = document.getElementById('telegramSuccessBox');

    if (!statusEl) return;

    statusEl.style.display = 'flex';
    if (successBox) successBox.style.display = 'none';

    statusEl.className = 'telegram-verify-status';
    statusEl.classList.add(type);

    if (iconEl) {
        if (type === 'loading') {
            iconEl.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        } else if (type === 'success') {
            iconEl.innerHTML = '<i class="fas fa-check-circle"></i>';
        } else if (type === 'error') {
            iconEl.innerHTML = '<i class="fas fa-exclamation-circle"></i>';
        }
    }

    if (textEl) textEl.textContent = message;
}

// Token maskalanganmi (saqlangan token o'rniga nuqtalar)
function isMaskedBotToken(v) {
    const t = String(v || '');
    return !t || t.includes('•') || t.includes('...');
}
function readTelegramInputs() {
    const rawBotToken = document.getElementById('groupBotToken')?.value?.trim() || '';
    const rawChannelId = document.getElementById('groupChannelId')?.value?.trim() || '';
    const chatType = document.getElementById('groupChatType')?.value || 'channel';
    let channelId = '';
    if (rawChannelId) {
        let v = rawChannelId.replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '').replace(/\/$/, '');
        if (/^-?\d+$/.test(v)) channelId = v;
        else { v = v.replace(/^@/, ''); channelId = /^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v) ? '@' + v : ''; }
    }
    return { rawBotToken, rawChannelId, channelId, chatType };
}
// Guruh saqlangandan keyin botni ulash (token shifrlanadi, webhook o'rnatiladi)
async function connectGroupTelegram(groupId) {
    const { rawBotToken, channelId, chatType } = readTelegramInputs();
    if (!channelId) return { skipped: true };
    const tokenChanged = rawBotToken && !isMaskedBotToken(rawBotToken);
    const channelChanged = String(currentTelegramData?.channelId || '') !== String(channelId);
    if (!tokenChanged && !channelChanged) return { skipped: true };
    if (!tokenChanged && !currentTelegramData?.botToken) {
        return { success: false, message: 'Bot token kiritilishi shart!' };
    }
    const response = await fetch(`${API.baseURL}/api/groups/${groupId}/telegram/save`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${Auth.getToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ botToken: rawBotToken, channelId, chatType })
    });
    return response.json();
}

async function verifyAndSaveTelegram() {
    if (telegramVerifyInProgress) return;

    const botTokenInput = document.getElementById('groupBotToken');
    const channelIdInput = document.getElementById('groupChannelId');
    const chatTypeSelect = document.getElementById('groupChatType');
    const verifyBtn = document.getElementById('verifyTelegramBtn');

    const rawBotToken = botTokenInput?.value?.trim() || '';
    const rawChannelId = channelIdInput?.value?.trim() || '';
    const normalizeChannelId = (v) => { let s = String(v||'').trim().replace(/^https?:\/\/(t\.me|telegram\.me)\//i,'').replace(/\/$/,''); if (/^-?\d+$/.test(s)) return s; s = s.replace(/^@/,''); return /^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(s) ? '@'+s : null; };
    const channelId = rawChannelId ? (normalizeChannelId(rawChannelId) || '') : '';
    const chatType = chatTypeSelect?.value || 'channel';

    if (!rawBotToken) {
        showToast('Bot Token kiritilishi shart!', 'error');
        if (botTokenInput) botTokenInput.focus();
        return;
    }

    if (!rawChannelId) {
        showToast('Kanal yoki guruh ID kiritilishi shart!', 'error');
        if (channelIdInput) channelIdInput.focus();
        return;
    }

    if (!channelId) {
        showToast('ID noto\'g\'ri format! Misol: -1001234567890 yoki @kanal_nomi', 'error');
        if (channelIdInput) channelIdInput.focus();
        return;
    }

    // Maskalangan token bo'lsa backend saqlangan tokenni ishlatadi;
    // guruh hali saqlanmagan bo'lsa haqiqiy token shart
    const botToken = rawBotToken;
    if (!editingGroupId && isMaskedBotToken(rawBotToken)) {
        showToast('Bot Token kiritilishi shart!', 'error');
        if (botTokenInput) botTokenInput.focus();
        return;
    }

    telegramVerifyInProgress = true;

    if (verifyBtn) {
        verifyBtn.disabled = true;
        verifyBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Tekshirilmoqda...</span>';
    }

    showTelegramVerifyStatus('loading', editingGroupId
        ? 'Bot va chat tekshirilmoqda...\nWebhook o\'rnatilmoqda...'
        : 'Bot va chat tekshirilmoqda...');

    try {
        const token = Auth.getToken();
        const endpoint = editingGroupId
            ? `${API.baseURL}/api/groups/${editingGroupId}/telegram/save`
            : `${API.baseURL}/api/groups/telegram/verify`;
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                botToken,
                channelId,
                chatType
            })
        });

        const data = await response.json();
        console.log('📥 Telegram save javobi:', data);

        if (data.success && !editingGroupId) {
            // Hali saqlanmagan guruh: faqat tekshirildi, guruh saqlanganda ulanadi
            const bot = data.data?.bot || {};
            const channel = data.data?.channel || {};
            showTelegramVerifyStatus('success',
                `✅ Tekshirildi! Bot: @${bot.username || 'bot'}\n💬 Chat: ${channel.title || channelId} (bot admin)\nGuruhni saqlasangiz bot avtomatik ulanadi.`);
            showTelegramSuccess({
                botName: bot.name || 'Bot',
                botUsername: bot.username || 'bot',
                channelTitle: channel.title || channelId,
                canPost: true,
                canDelete: data.data?.permissions?.canDeleteMessages !== false
            });
            showToast('✅ Bot va chat tekshirildi! Endi guruhni saqlang.', 'success');
        } else if (data.success) {
            showTelegramVerifyStatus('success', '✅ Muvaffaqiyatli ulandi!\n🔗 Webhook o\'rnatildi!');

            const savedTg = data.telegram || {};
            showTelegramSuccess({
                botName: savedTg.botName || 'Bot',
                botUsername: savedTg.botUsername || 'bot',
                channelTitle: savedTg.channelTitle || channelId,
                canPost: true,
                canDelete: true
            });

            currentTelegramData = {
                botToken,
                botUsername: savedTg.botUsername,
                botName: savedTg.botName,
                channelId,
                channelTitle: savedTg.channelTitle,
                chatType: savedTg.chatType || chatType,
                verified: true
            };

            const groupIndex = allGroups.findIndex(g => String(g._id) === String(editingGroupId));
            if (groupIndex >= 0) {
                allGroups[groupIndex].telegram = currentTelegramData;
                renderGroups();
            }

            showToast('✅ Telegram sozlamalari saqlandi!\nWebhook o\'rnatildi!', 'success');

            setTimeout(() => checkWebhookStatus(editingGroupId), 1500);
        } else {
            const errorMessage = data.message || 'Xatolik yuz berdi!';
            showTelegramVerifyStatus('error', errorMessage);
            showToast(errorMessage, 'error');

            if (data.action === 'check_token' && botTokenInput) {
                botTokenInput.focus();
            } else if (data.action === 'check_channel_id' && channelIdInput) {
                channelIdInput.focus();
            }
        }
    } catch (error) {
        console.error('❌ Telegram verify xatosi:', error);
        showTelegramVerifyStatus('error', 'Tarmoq xatosi!');
        showToast('Tarmoq xatosi!', 'error');
    } finally {
        telegramVerifyInProgress = false;
        if (verifyBtn) {
            verifyBtn.disabled = false;
            verifyBtn.innerHTML = '<i class="fas fa-check-circle"></i> <span>Tekshirish va Ulash</span>';
        }
    }
}

async function checkWebhookStatus(groupId) {
    try {
        const token = Auth.getToken();
        const response = await fetch(`${API.baseURL}/api/groups/${groupId}/telegram/webhook-status`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();

        if (data.success && data.webhook) {
            const wh = data.webhook;
            if (wh.set && wh.correctFormat) {
                console.log('✅ Webhook to\'g\'ri o\'rnatilgan');
            } else if (wh.set && !wh.correctFormat) {
                console.warn('⚠️ Webhook noto\'g\'ri URL bilan o\'rnatilgan');
                showToast('⚠️ Webhook noto\'g\'ri o\'rnatilgan!', 'error');
            } else {
                console.warn('⚠️ Webhook o\'rnatilmagan');
                showToast('⚠️ Webhook o\'rnatilmagan!', 'error');
            }
        }
    } catch (error) {
        console.error('Webhook check xatosi:', error);
    }
}

async function deleteTelegram() {
    if (!editingGroupId) {
        // Guruh hali saqlanmagan — shunchaki maydonlarni tozalaymiz
        resetTelegramSection();
        showToast('Telegram maydonlari tozalandi!', 'success');
        return;
    }

    if (!(await appConfirm('Telegram sozlamalarini o\'chirmoqchimisiz?\n\nBu guruh uchun bot, kanal/guruh va webhook o\'chiriladi.'))) {
        return;
    }

    try {
        const token = Auth.getToken();
        const response = await fetch(`${API.baseURL}/api/groups/${editingGroupId}/telegram`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (data.success) {
            showToast('Telegram sozlamalari o\'chirildi!', 'success');
            resetTelegramSection();

            const groupIndex = allGroups.findIndex(g => String(g._id) === String(editingGroupId));
            if (groupIndex >= 0) {
                delete allGroups[groupIndex].telegram;
                renderGroups();
            }
        } else {
            showToast(data.message || 'Xatolik!', 'error');
        }
    } catch (error) {
        console.error('❌ Telegram delete xatosi:', error);
        showToast('Tarmoq xatosi!', 'error');
    }
}

// ═══════════════════════════════════════════════════════════
// SCHEDULE ROWS
// ═══════════════════════════════════════════════════════════
function renderScheduleRows() {
    const container = document.getElementById('scheduleContainer');
    if (!container) return;

    if (scheduleRows.length === 0) {
        container.innerHTML = `
            <div class="schedule-empty">
                <i class="fas fa-calendar-times"></i>
                <p>Hozircha dars kunlari yo'q</p>
                <small>"Dars kuni qo'shish" tugmasini bosing</small>
            </div>
        `;
        return;
    }

    container.innerHTML = scheduleRows.map((row, index) => `
        <div class="schedule-row" data-index="${index}">
            <div class="schedule-field">
                <label>Kun</label>
                <select class="schedule-day" data-index="${index}" onchange="updateScheduleRow(${index}, 'day', this.value)">
                    ${DAYS.map(d => `<option value="${d}" ${row.day === d ? 'selected' : ''}>${d}</option>`).join('')}
                </select>
            </div>
            <div class="schedule-field">
                <label>Boshlanish</label>
                <input type="time" class="schedule-start" data-index="${index}" value="${escapeHtml(row.startTime)}" onchange="updateScheduleRow(${index}, 'startTime', this.value)" />
            </div>
            <div class="schedule-field">
                <label>Tugash</label>
                <input type="time" class="schedule-end" data-index="${index}" value="${escapeHtml(row.endTime)}" onchange="updateScheduleRow(${index}, 'endTime', this.value)" />
            </div>
            <div class="schedule-field">
                <label>Xona</label>
                <input type="text" class="schedule-room" data-index="${index}" value="${escapeHtml(row.room)}" placeholder="101" onchange="updateScheduleRow(${index}, 'room', this.value)" />
            </div>
            <button type="button" class="btn-remove-schedule" onclick="removeScheduleRow(${index})" title="O'chirish">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `).join('');
}

function addScheduleRow() {
    scheduleRows.push({
        day: 'Dushanba',
        startTime: '09:00',
        endTime: '10:00',
        room: ''
    });
    renderScheduleRows();
}

function removeScheduleRow(index) {
    scheduleRows.splice(index, 1);
    renderScheduleRows();
}

function updateScheduleRow(index, field, value) {
    if (scheduleRows[index]) {
        scheduleRows[index][field] = value;
    }
}

// ═══════════════════════════════════════════════════════════
// STUDENTS SELECTOR
// ═══════════════════════════════════════════════════════════
function renderStudentsList() {
    const container = document.getElementById('studentsList');
    if (!container) return;

    const search = (document.getElementById('studentsSearchInput')?.value || '').toLowerCase();

    let filtered = allStudents.slice();
    if (search) {
        filtered = filtered.filter(s =>
            (s.fullName || '').toLowerCase().includes(search) ||
            (s.phone || '').includes(search)
        );
    }

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="students-empty">
                <i class="fas fa-user-slash"></i>
                <p>${allStudents.length === 0 ? 'O\'quvchilar yo\'q' : 'O\'quvchi topilmadi'}</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(student => {
        const isSelected = selectedStudents.has(String(student._id));
        const initial = escapeHtml((student.fullName || 'A').charAt(0).toUpperCase());
        const teacher = allTeachers.find(t => String(t._id) === String(student.teacherId));

        let avatarHtml = initial;
        if (student.avatar) {
            const safeAvatar = escapeHtml(student.avatar);
            avatarHtml = isVideoMediaUrl(student.avatar)
                ? `<video src="${safeAvatar}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;border-radius:inherit;"></video>`
                : `<img src="${safeAvatar}" alt="${escapeHtml(student.fullName)}" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='flex';" /><span style="display:none;">${initial}</span>`;
        }

        return `
            <label class="student-item ${isSelected ? 'selected' : ''}" data-student-id="${student._id}">
                <input type="checkbox"
                       class="student-checkbox"
                       data-student-id="${student._id}"
                       ${isSelected ? 'checked' : ''}
                       onchange="toggleStudent('${student._id}')" />
                <div class="student-avatar">
                    ${avatarHtml}
                </div>
                <div class="student-info">
                    <div class="student-name">${escapeHtml(student.fullName)}</div>
                    <div class="student-meta">
                        ${student.phone ? `<i class="fas fa-phone"></i> ${escapeHtml(student.phone)}` : ''}
                        ${teacher ? ` • <i class="fas fa-chalkboard-teacher"></i> ${escapeHtml(teacher.fullName)}` : ''}
                    </div>
                </div>
                <div class="student-check-icon">
                    <i class="fas fa-check-circle"></i>
                </div>
            </label>
        `;
    }).join('');
}

function toggleStudent(studentId) {
    const id = String(studentId);
    if (selectedStudents.has(id)) {
        selectedStudents.delete(id);
    } else {
        selectedStudents.add(id);
    }
    updateSelectedCount();
    renderStudentsList();
}

function updateSelectedCount() {
    const el = document.getElementById('selectedStudentsCount');
    if (el) el.textContent = `${selectedStudents.size} ta tanlandi`;
}

// ═══════════════════════════════════════════════════════════
// FORM SUBMIT — SAQLASH
// ═══════════════════════════════════════════════════════════
async function handleGroupSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('groupName')?.value?.trim() || '';
    const type = document.getElementById('groupType')?.value || 'Til';
    const subject = getSelectedSubjectValue();
    const description = document.getElementById('groupDescription')?.value?.trim() || '';
    const password = document.getElementById('groupPassword')?.value?.trim() || '';
    const teacherId = document.getElementById('groupTeacher')?.value || '';
    const status = document.getElementById('groupStatus')?.value || 'active';
    const students = Array.from(selectedStudents);

    if (!name) {
        showToast('Guruh nomi majburiy!', 'error');
        document.getElementById('groupName')?.focus();
        return;
    }

    const subjectGroup = document.getElementById('groupSubjectGroup');
    if (subjectGroup && (type === 'Til' || type === 'IT') && !subject) {
        showToast(type === 'Til' ? 'Qaysi til ekanligini tanlang!' : 'Yo\'nalishni tanlang!', 'error');
        const customEl = document.getElementById('groupSubjectCustom');
        const selectEl = document.getElementById('groupSubjectSelect');
        if (customEl && customEl.style.display !== 'none') customEl.focus();
        else if (selectEl) selectEl.focus();
        return;
    }

    for (const row of scheduleRows) {
        if (!row.day || !row.startTime || !row.endTime) {
            showToast('Dars jadvalida barcha maydonlarni to\'ldiring!', 'error');
            return;
        }
        if (row.startTime >= row.endTime) {
            showToast('Dars boshlanish vaqti tugash vaqtidan oldin bo\'lishi kerak!', 'error');
            return;
        }
    }

    const btn = document.getElementById('groupSaveBtn');
    const originalHtml = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';
    }

    try {
        const payload = {
            name,
            type,
            subject,
            description,
            password,
            teacherId: teacherId || null,
            students,
            schedule: scheduleRows,
            status
        };

        const wasEditing = !!editingGroupId;
        const res = wasEditing
            ? await API.updateGroup(editingGroupId, payload)
            : await API.createGroup(payload);

        if (res.success) {
            const savedId = editingGroupId || res.data?._id || res.data?.id;

            if (savedId && selectedGroupAvatarFile) {
                const avatarRes = await uploadGroupAvatarFile(savedId, selectedGroupAvatarFile);
                if (!avatarRes || !avatarRes.success) {
                    showToast(avatarRes?.message || 'Guruh saqlandi, lekin rasm yuklanmadi!', 'error');
                }
            } else if (savedId && removeGroupAvatarFlag && wasEditing) {
                await deleteGroupAvatarFile(savedId);
            }

            // Bot token + ID kiritilgan bo'lsa guruh bilan birga ulanadi
            if (savedId) {
                try {
                    const tg = await connectGroupTelegram(savedId);
                    if (tg && !tg.skipped && !tg.success) {
                        editingGroupId = savedId;
                        showToast('Guruh saqlandi, lekin bot ulanmadi: ' + (tg.message || 'xatolik'), 'error');
                        showTelegramVerifyStatus('error', tg.message || 'Bot ulanmadi!');
                        await loadAllData();
                        return;
                    }
                    if (tg && tg.success) {
                        showToast('✅ Guruh saqlandi va bot ulandi! Webhook o\'rnatildi.', 'success');
                    }
                } catch (tgErr) {
                    editingGroupId = savedId;
                    showToast('Guruh saqlandi, lekin bot ulanishda tarmoq xatosi!', 'error');
                    await loadAllData();
                    return;
                }
            }

            showToast(wasEditing ? 'Guruh yangilandi!' : 'Guruh yaratildi!', 'success');
            closeGroupModal();
            await loadAllData();
        } else {
            showToast(res.message || 'Xatolik!', 'error');
        }
    } catch (error) {
        console.error('❌ Saqlash xatosi:', error);
        showToast('Tarmoq xatosi!', 'error');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = originalHtml;
        }
    }
}

// ═══════════════════════════════════════════════════════════
// MODAL YOPISH
// ═══════════════════════════════════════════════════════════
function closeGroupModal() {
    document.getElementById('groupModal')?.classList.remove('active');
    editingGroupId = null;
    selectedStudents.clear();
    scheduleRows = [];
    currentTelegramData = null;
    selectedGroupAvatarFile = null;
    removeGroupAvatarFlag = false;
    currentGroupAvatarUrl = null;
    if (_groupAvatarPreviewUrl) {
        try { URL.revokeObjectURL(_groupAvatarPreviewUrl); } catch (e) {}
        _groupAvatarPreviewUrl = null;
    }
}

// ═══════════════════════════════════════════════════════════
// VIEW MODAL
// ═══════════════════════════════════════════════════════════
async function openViewModal(groupId) {
    const loadingModal = showGroupLoadingModal('Guruh');
    try {
        const res = await withGroupTimeout(API.getGroup(groupId));
        if (!document.body.contains(loadingModal)) return;
        if (!res.success) {
            showToast(res.message || 'Guruh topilmadi!', 'error');
            return;
        }

        const group = res.data;
        viewGroupId = groupId;

        const nameEl = document.getElementById('viewGroupName');
        if (nameEl) nameEl.textContent = group.name;

        const students = group.studentDetails || [];

        let studentsHtml = '';
        if (students.length === 0) {
            studentsHtml = `<div class="view-empty"><i class="fas fa-user-slash"></i> O'quvchilar yo'q</div>`;
        } else {
            studentsHtml = students.map(s => {
                const initial = escapeHtml((s.fullName || 'A').charAt(0).toUpperCase());
                const statusClass = s.status === 'active' ? 'active' : 'inactive';
                let sAvatarHtml = initial;
                if (s.avatar) {
                    const safeAv = escapeHtml(s.avatar);
                    sAvatarHtml = isVideoMediaUrl(s.avatar)
                        ? `<video src="${safeAv}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;border-radius:inherit;"></video>`
                        : `<img src="${safeAv}" alt="${escapeHtml(s.fullName)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='flex';" /><span style="display:none;">${initial}</span>`;
                }

                return `
                    <div class="view-student-item">
                        <div class="view-student-avatar" style="overflow:hidden;">${sAvatarHtml}</div>
                        <div class="view-student-info">
                            <div class="view-student-name">${escapeHtml(s.fullName)}</div>
                            <div class="view-student-phone">
                                ${s.phone ? `<i class="fas fa-phone"></i> ${escapeHtml(s.phone)}` : '—'}
                            </div>
                        </div>
                        <span class="view-student-status ${statusClass}">
                            ${s.status === 'active' ? 'Faol' : 'Nofaol'}
                        </span>
                    </div>
                `;
            }).join('');
        }

        let scheduleHtml = '';
        if ((group.schedule || []).length === 0) {
            scheduleHtml = `<div class="view-empty"><i class="fas fa-calendar-times"></i> Dars jadvali yo'q</div>`;
        } else {
            scheduleHtml = group.schedule.map(l =>
                `<div class="view-schedule-item">
                    <span class="schedule-day">
                        <i class="fas fa-calendar-day"></i> ${escapeHtml(l.day)}
                    </span>
                    <span class="schedule-time">
                        <i class="fas fa-clock"></i> ${escapeHtml(l.startTime)}-${escapeHtml(l.endTime)}
                    </span>
                    ${l.room ? `<span class="schedule-room"><i class="fas fa-door-open"></i> ${escapeHtml(l.room)}</span>` : ''}
                </div>`
            ).join('');
        }

        let telegramHtml = '';
        if (group.telegram?.botToken && group.telegram?.verified) {
            const chatTypeLabel = group.telegram.chatType === 'group' ? 'Guruh' : 'Kanal';
            telegramHtml = `
                <div class="view-telegram-info verified">
                    <div class="view-telegram-header">
                        <i class="fab fa-telegram"></i>
                        <span>Telegram Bot</span>
                        <span class="badge-verified"><i class="fas fa-check-circle"></i> Ulangan</span>
                    </div>
                    <div class="view-telegram-details">
                        <div class="detail-row">
                            <span class="label">Bot:</span>
                            <span class="value">@${escapeHtml(group.telegram.botUsername || 'bot')}</span>
                        </div>
                        <div class="detail-row">
                            <span class="label">Turi:</span>
                            <span class="value">${chatTypeLabel}</span>
                        </div>
                        <div class="detail-row">
                            <span class="label">${chatTypeLabel}:</span>
                            <span class="value">${escapeHtml(group.telegram.channelTitle || group.telegram.channelId || '-')}</span>
                        </div>
                    </div>
                </div>
            `;
        } else if (group.telegram?.botToken) {
            telegramHtml = `
                <div class="view-telegram-info warning">
                    <div class="view-telegram-header">
                        <i class="fab fa-telegram"></i>
                        <span>Telegram Bot</span>
                        <span class="badge-warning"><i class="fas fa-exclamation-circle"></i> Tekshirilmagan</span>
                    </div>
                </div>
            `;
        } else {
            telegramHtml = `
                <div class="view-telegram-info not-set">
                    <div class="view-telegram-header">
                        <i class="fab fa-telegram"></i>
                        <span>Telegram Bot</span>
                        <span class="badge-not-set">Sozlanmagan</span>
                    </div>
                    <p class="view-telegram-hint">Bu guruhga alohida bot va kanal/guruh qo'shilmagan.</p>
                </div>
            `;
        }

        const viewContent = document.getElementById('viewGroupContent');
        if (viewContent) {
            viewContent.innerHTML = `
                <div style="display:flex;align-items:center;gap:16px;margin-bottom:18px;padding:14px;background:var(--bg-hover);border-radius:12px;border:1px solid var(--border-color);">
                    <div class="group-avatar" style="width:68px;height:68px;font-size:1.6rem;border-radius:14px;flex-shrink:0;overflow:hidden;">
                        ${renderGroupAvatarHtml(group)}
                    </div>
                    <div style="min-width:0;flex:1;">
                        <div style="font-size:1.05rem;font-weight:700;color:var(--text-primary);margin-bottom:4px;word-break:break-word;">
                            ${escapeHtml(group.name)}
                        </div>
                        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                            <span class="status-badge ${group.status === 'active' ? 'active' : 'inactive'}">
                                ${group.status === 'active' ? 'Faol' : 'Nofaol'}
                            </span>
                            ${group.type ? `<span style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(group.type)}</span>` : ''}
                            ${group.subject ? `<span style="font-size:0.75rem;color:var(--text-secondary);font-weight:600;">• ${escapeHtml(group.subject)}</span>` : ''}
                        </div>
                    </div>
                </div>

                <div class="view-section">
                    <div class="view-section-title">
                        <i class="fas fa-info-circle"></i> Guruh haqida
                    </div>
                    <div class="view-info-grid">
                        <div class="view-info-item">
                            <div class="view-info-label">Holati</div>
                            <div class="view-info-value">
                                <span class="status-badge ${group.status === 'active' ? 'active' : 'inactive'}">
                                    ${group.status === 'active' ? 'Faol' : 'Nofaol'}
                                </span>
                            </div>
                        </div>
                        <div class="view-info-item">
                            <div class="view-info-label">Ustoz</div>
                            <div class="view-info-value">
                                ${group.teacherName ? escapeHtml(group.teacherName) : 'Biriktirilmagan'}
                            </div>
                        </div>
                        <div class="view-info-item">
                            <div class="view-info-label">O'quvchilar</div>
                            <div class="view-info-value">${students.length} ta</div>
                        </div>
                        <div class="view-info-item">
                            <div class="view-info-label">Parol</div>
                            <div class="view-info-value">
                                ${group.password ? `<code>${escapeHtml(group.password)}</code>` : 'Yo\'q'}
                            </div>
                        </div>
                    </div>
                    ${group.description ? `
                        <div class="view-description">
                            <i class="fas fa-align-left"></i>
                            ${escapeHtml(group.description)}
                        </div>
                    ` : ''}
                </div>

                ${telegramHtml}

                <div class="view-section">
                    <div class="view-section-title">
                        <i class="fas fa-calendar-alt"></i> Dars jadvali
                    </div>
                    <div class="view-schedule">
                        ${scheduleHtml}
                    </div>
                </div>

                <div class="view-section">
                    <div class="view-section-title">
                        <i class="fas fa-graduation-cap"></i> O'quvchilar (${students.length})
                    </div>
                    <div class="view-students">
                        ${studentsHtml}
                    </div>
                </div>
            `;

            if (window.MediaLoop) {
                MediaLoop.scan(viewContent);
            }
        }

        document.getElementById('viewGroupModal')?.classList.add('active');
    } catch (error) {
        if (document.body.contains(loadingModal)) showToast('Tarmoq xatosi!', 'error');
        console.error('❌ View xatosi:', error);
    } finally {
        loadingModal.remove();
    }
}

function closeViewModal() {
    document.getElementById('viewGroupModal')?.classList.remove('active');
    viewGroupId = null;
}

function editFromView() {
    const id = viewGroupId;
    closeViewModal();
    if (id) setTimeout(() => openEditModal(id), 200);
}

// ═══════════════════════════════════════════════════════════
// CONFIRM DELETE
// ═══════════════════════════════════════════════════════════
function confirmDeleteGroup(groupId, groupName) {
    const group = allGroups.find(g => String(g._id) === String(groupId));
    if (!group) {
        showToast('Guruh topilmadi!', 'error');
        return;
    }

    _deleteGroupState.groupId = groupId;
    _deleteGroupState.groupName = group.name;
    _deleteGroupState.isDeleting = false;

    const expectedCommand = `cc delete ${group.name}`;

    const modal = document.getElementById('deleteGroupModal');
    const nameEl = document.getElementById('deleteGroupName');
    const nameHintEl = document.getElementById('deleteGroupNameHint');
    const inputEl = document.getElementById('deleteGroupConfirmInput');
    const errorEl = document.getElementById('deleteGroupError');
    const progressEl = document.getElementById('deleteGroupProgress');

    if (!modal || !inputEl) return;

    if (nameEl) nameEl.textContent = group.name;
    if (nameHintEl) nameHintEl.textContent = group.name;

    inputEl.value = '';
    inputEl.disabled = false;
    inputEl.style.borderColor = 'var(--border-color)';
    inputEl.style.opacity = '1';
    inputEl.style.background = 'var(--bg-input)';
    inputEl.placeholder = expectedCommand;

    if (errorEl) errorEl.style.display = 'none';
    if (progressEl) {
        progressEl.style.display = 'none';
        progressEl.innerHTML = '';
        progressEl.style.background = 'var(--bg-hover)';
    }

    const oldOkBtn = document.getElementById('deleteGroupOk');
    const oldCancelBtn = document.getElementById('deleteGroupCancel');
    const oldCloseBtn = document.getElementById('deleteGroupClose');

    const newOkBtn = document.createElement('button');
    newOkBtn.type = 'button';
    newOkBtn.id = 'deleteGroupOk';
    newOkBtn.className = 'btn-danger';
    newOkBtn.disabled = true;
    newOkBtn.style.cssText = 'width: auto; padding: 10px 20px; opacity: 0.5; cursor: not-allowed;';
    newOkBtn.innerHTML = '<i class="fas fa-trash"></i> O\'chirish';
    if (oldOkBtn) oldOkBtn.parentNode.replaceChild(newOkBtn, oldOkBtn);

    const newCancelBtn = document.createElement('button');
    newCancelBtn.type = 'button';
    newCancelBtn.id = 'deleteGroupCancel';
    newCancelBtn.className = 'btn-secondary';
    newCancelBtn.style.cssText = 'width: auto; padding: 10px 20px;';
    newCancelBtn.textContent = 'Bekor qilish';
    if (oldCancelBtn) oldCancelBtn.parentNode.replaceChild(newCancelBtn, oldCancelBtn);

    const newCloseBtn = document.createElement('button');
    newCloseBtn.type = 'button';
    newCloseBtn.id = 'deleteGroupClose';
    newCloseBtn.className = 'modal-close';
    newCloseBtn.innerHTML = '×';
    if (oldCloseBtn) oldCloseBtn.parentNode.replaceChild(newCloseBtn, oldCloseBtn);

    modal.classList.add('active');
    setTimeout(() => inputEl.focus(), 150);

    const validate = () => {
        const typed = inputEl.value;
        if (typed.length === 0) {
            inputEl.style.borderColor = 'var(--border-color)';
            newOkBtn.disabled = true;
            newOkBtn.style.opacity = '0.5';
            newOkBtn.style.cursor = 'not-allowed';
        } else if (typed === expectedCommand) {
            inputEl.style.borderColor = 'var(--color-success)';
            newOkBtn.disabled = false;
            newOkBtn.style.opacity = '1';
            newOkBtn.style.cursor = 'pointer';
        } else {
            inputEl.style.borderColor = 'var(--color-danger)';
            newOkBtn.disabled = true;
            newOkBtn.style.opacity = '0.5';
            newOkBtn.style.cursor = 'not-allowed';
        }
    };

    inputEl.oninput = validate;
    inputEl.onpaste = () => setTimeout(validate, 20);
    inputEl.onkeydown = (e) => {
        if (e.key === 'Enter' && !newOkBtn.disabled && !_deleteGroupState.isDeleting) {
            e.preventDefault();
            newOkBtn.click();
        }
    };

    newOkBtn.onclick = async () => {
        if (_deleteGroupState.isDeleting) return;
        if (inputEl.value !== expectedCommand) return;

        _deleteGroupState.isDeleting = true;

        newOkBtn.disabled = true;
        newOkBtn.style.cursor = 'not-allowed';
        newOkBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> O\'chirilmoqda...';

        inputEl.disabled = true;
        inputEl.style.opacity = '0.6';
        inputEl.style.background = 'var(--bg-hover)';

        newCancelBtn.disabled = true;
        newCloseBtn.style.display = 'none';

        if (progressEl) {
            progressEl.style.display = 'block';
            progressEl.style.background = 'var(--bg-hover)';
            progressEl.innerHTML = `
                <div style="display: flex; align-items: center; justify-content: center; gap: 10px;">
                    <div style="width: 22px; height: 22px; border: 2.5px solid var(--border-color); border-top-color: var(--text-primary); border-radius: 50%; animation: spin 0.8s linear infinite; flex-shrink: 0;"></div>
                    <span style="font-size: 0.88rem; color: var(--text-primary); font-weight: 600;">O'chirilmoqda...</span>
                </div>
            `;
        }

        try {
            const res = await API.deleteGroup(groupId);

            if (res.success) {
                if (progressEl) {
                    progressEl.style.background = 'linear-gradient(180deg, rgba(52,199,89,0.12) 0%, rgba(52,199,89,0.05) 100%)';
                    progressEl.innerHTML = `
                        <div style="text-align: center; padding: 4px 0;">
                            <div style="width: 52px; height: 52px; border-radius: 50%; background: #34c759; color: #fff; display: inline-flex; align-items: center; justify-content: center; font-size: 1.5rem; margin-bottom: 10px; box-shadow: 0 4px 14px rgba(52,199,89,0.4);">
                                <i class="fas fa-check"></i>
                            </div>
                            <div style="font-size: 1.05rem; font-weight: 800; color: #065f46; margin-bottom: 4px;">O'chirildi!</div>
                            <div style="font-size: 0.8rem; color: #065f46; opacity: 0.8;">
                                "${escapeHtml(group.name)}" guruhi muvaffaqiyatli o'chirildi
                            </div>
                        </div>
                    `;
                }

                newOkBtn.style.display = 'none';
                newCancelBtn.textContent = 'Yopish';
                newCancelBtn.className = 'btn-primary';
                newCancelBtn.disabled = false;

                newCancelBtn.onclick = () => {
                    closeDeleteGroupModal(true);
                    loadAllData();
                };

                setTimeout(() => {
                    loadAllData().catch(err => console.warn('Reload xatosi:', err));
                }, 600);

                setTimeout(() => {
                    closeDeleteGroupModal(true);
                }, 2500);
            } else {
                if (progressEl) progressEl.style.display = 'none';
                if (errorEl) {
                    document.getElementById('deleteGroupErrorText').textContent = res.message || 'O\'chirishda xatolik!';
                    errorEl.style.display = 'flex';
                }

                newOkBtn.disabled = false;
                newOkBtn.style.cursor = 'pointer';
                newOkBtn.style.opacity = '1';
                newOkBtn.innerHTML = '<i class="fas fa-trash"></i> O\'chirish';
                inputEl.disabled = false;
                inputEl.style.opacity = '1';
                inputEl.style.background = 'var(--bg-input)';
                inputEl.style.borderColor = 'var(--color-danger)';

                newCancelBtn.disabled = false;
                newCloseBtn.style.display = 'flex';
                _deleteGroupState.isDeleting = false;
            }
        } catch (error) {
            console.error('❌ Delete xatosi:', error);
            if (progressEl) progressEl.style.display = 'none';
            if (errorEl) {
                document.getElementById('deleteGroupErrorText').textContent = 'Tarmoq xatosi! Qayta urinib ko\'ring.';
                errorEl.style.display = 'flex';
            }

            newOkBtn.disabled = false;
            newOkBtn.style.cursor = 'pointer';
            newOkBtn.style.opacity = '1';
            newOkBtn.innerHTML = '<i class="fas fa-trash"></i> O\'chirish';
            inputEl.disabled = false;
            inputEl.style.opacity = '1';
            inputEl.style.background = 'var(--bg-input)';

            newCancelBtn.disabled = false;
            newCloseBtn.style.display = 'flex';
            _deleteGroupState.isDeleting = false;
        }
    };

    newCancelBtn.onclick = () => closeDeleteGroupModal();
    newCloseBtn.onclick = () => closeDeleteGroupModal();

    let deleteClickCount = 0;
    let deleteClickTimer = null;
    modal.onclick = (e) => {
        if (e.target === modal) {
            deleteClickCount++;
            if (deleteClickCount === 1) {
                deleteClickTimer = setTimeout(() => { deleteClickCount = 0; }, 2000);
            } else if (deleteClickCount === 2) {
                clearTimeout(deleteClickTimer);
                deleteClickCount = 0;
                closeDeleteGroupModal();
            }
        }
    };

    if (window._deleteGroupEscHandler) {
        document.removeEventListener('keydown', window._deleteGroupEscHandler);
    }
    window._deleteGroupEscHandler = (e) => {
        if (e.key === 'Escape') closeDeleteGroupModal();
    };
    document.addEventListener('keydown', window._deleteGroupEscHandler);
}

function closeDeleteGroupModal(force = false) {
    if (_deleteGroupState.isDeleting && !force) return;

    const modal = document.getElementById('deleteGroupModal');
    if (modal) modal.classList.remove('active');

    if (window._deleteGroupEscHandler) {
        document.removeEventListener('keydown', window._deleteGroupEscHandler);
        window._deleteGroupEscHandler = null;
    }

    setTimeout(() => {
        _deleteGroupState = { groupId: null, groupName: null, isDeleting: false };
    }, 300);
}

// ═══════════════════════════════════════════════════════════
// ESKI CONFIRM
// ═══════════════════════════════════════════════════════════
function showConfirm(message, callback) {
    document.getElementById('confirmMessage').textContent = message;
    confirmCallback = callback;
    document.getElementById('confirmModal')?.classList.add('active');
}

function closeConfirm() {
    document.getElementById('confirmModal')?.classList.remove('active');
    confirmCallback = null;
}

// ═══════════════════════════════════════════════════════════
// EVENT LISTENERLAR
// ═══════════════════════════════════════════════════════════
function setupListeners() {
    setupDoubleClickOverlay(document.getElementById('groupModal'), closeGroupModal);
    setupDoubleClickOverlay(document.getElementById('viewGroupModal'), closeViewModal);
    setupDoubleClickOverlay(document.getElementById('confirmModal'), closeConfirm);

    const searchInput = document.getElementById('groupsSearchInput');
    if (searchInput) {
        let searchTimer;
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimer);
            searchTimer = setTimeout(() => renderGroups(), 300);
        });
    }

    const statusFilter = document.getElementById('groupsStatusFilter');
    if (statusFilter) statusFilter.addEventListener('change', renderGroups);

    const teacherFilter = document.getElementById('groupsTeacherFilter');
    if (teacherFilter) teacherFilter.addEventListener('change', renderGroups);

    const addBtn = document.getElementById('addGroupBtn');
    if (addBtn) addBtn.addEventListener('click', openCreateModal);

    const form = document.getElementById('groupForm');
    if (form) form.addEventListener('submit', handleGroupSubmit);

    const modalClose = document.getElementById('groupModalClose');
    if (modalClose) modalClose.addEventListener('click', closeGroupModal);

    const cancelBtn = document.getElementById('groupCancelBtn');
    if (cancelBtn) cancelBtn.addEventListener('click', closeGroupModal);

    // ⭐ Turi va Yo'nalish o'zgarishi
    const groupTypeSelect = document.getElementById('groupType');
    if (groupTypeSelect) {
        groupTypeSelect.addEventListener('change', () => updateSubjectField(''));
    }

    const groupSubjectSelect = document.getElementById('groupSubjectSelect');
    if (groupSubjectSelect) {
        groupSubjectSelect.addEventListener('change', handleSubjectSelectChange);
    }

    // ⭐ Guruh Avatar tugmalari
    const btnAvatarCamera = document.getElementById('btnGroupAvatarCamera');
    if (btnAvatarCamera) {
        btnAvatarCamera.addEventListener('click', () => {
            if (typeof AvatarUpload === 'undefined') {
                showToast('Kamera moduli yuklanmagan!', 'error');
                return;
            }
            AvatarUpload.openForNew('group', (file) => handlePickedGroupAvatarFile(file));
        });
    }

    const btnAvatarGallery = document.getElementById('btnGroupAvatarGallery');
    if (btnAvatarGallery) {
        btnAvatarGallery.addEventListener('click', () => {
            if (typeof AvatarUpload !== 'undefined' && typeof AvatarUpload.openFilePicker === 'function') {
                AvatarUpload.openFilePicker((file) => handlePickedGroupAvatarFile(file));
            } else {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm';
                input.onchange = (ev) => {
                    if (ev.target.files?.[0]) handlePickedGroupAvatarFile(ev.target.files[0]);
                };
                input.click();
            }
        });
    }

    const btnAvatarRemove = document.getElementById('btnGroupAvatarRemove');
    if (btnAvatarRemove) {
        btnAvatarRemove.addEventListener('click', () => {
            selectedGroupAvatarFile = null;
            removeGroupAvatarFlag = true;
            currentGroupAvatarUrl = null;
            const fallbackName = document.getElementById('groupName')?.value?.trim() || 'G';
            updateGroupAvatarPreview(null, fallbackName);
        });
    }

    const groupNameInput = document.getElementById('groupName');
    if (groupNameInput) {
        groupNameInput.addEventListener('input', () => {
            if (!selectedGroupAvatarFile && !currentGroupAvatarUrl) {
                updateGroupAvatarPreview(null, groupNameInput.value.trim() || 'G');
            }
        });
    }

    const passwordToggle = document.getElementById('togglePasswordBtn');
    if (passwordToggle) {
        passwordToggle.addEventListener('click', () => {
            const input = document.getElementById('groupPassword');
            const icon = passwordToggle.querySelector('i');
            if (!input || !icon) return;
            if (input.type === 'password') {
                input.type = 'text';
                icon.className = 'fas fa-eye-slash';
            } else {
                input.type = 'password';
                icon.className = 'fas fa-eye';
            }
        });
    }

    const botTokenToggle = document.getElementById('toggleBotTokenBtn');
    if (botTokenToggle) {
        botTokenToggle.addEventListener('click', () => {
            const input = document.getElementById('groupBotToken');
            const icon = botTokenToggle.querySelector('i');
            if (!input || !icon) return;
            if (input.type === 'password') {
                input.type = 'text';
                icon.className = 'fas fa-eye-slash';
            } else {
                input.type = 'password';
                icon.className = 'fas fa-eye';
            }
        });
    }

    const chatTypeSelect = document.getElementById('groupChatType');
    if (chatTypeSelect) {
        chatTypeSelect.addEventListener('change', updateTelegramInputPlaceholder);
    }

    const verifyBtn = document.getElementById('verifyTelegramBtn');
    if (verifyBtn) verifyBtn.addEventListener('click', verifyAndSaveTelegram);

    const deleteBtn = document.getElementById('deleteTelegramBtn');
    if (deleteBtn) deleteBtn.addEventListener('click', deleteTelegram);

    const addScheduleBtn = document.getElementById('addScheduleBtn');
    if (addScheduleBtn) addScheduleBtn.addEventListener('click', addScheduleRow);

    const studentsSearch = document.getElementById('studentsSearchInput');
    if (studentsSearch) {
        let stTimer;
        studentsSearch.addEventListener('input', () => {
            clearTimeout(stTimer);
            stTimer = setTimeout(() => renderStudentsList(), 200);
        });
    }

    const viewClose = document.getElementById('viewGroupClose');
    if (viewClose) viewClose.addEventListener('click', closeViewModal);

    const viewCloseBtn = document.getElementById('viewGroupCloseBtn');
    if (viewCloseBtn) viewCloseBtn.addEventListener('click', closeViewModal);

    const viewEditBtn = document.getElementById('viewGroupEditBtn');
    if (viewEditBtn) viewEditBtn.addEventListener('click', editFromView);

    const confirmClose = document.getElementById('confirmClose');
    if (confirmClose) confirmClose.addEventListener('click', closeConfirm);

    const confirmCancel = document.getElementById('confirmCancel');
    if (confirmCancel) confirmCancel.addEventListener('click', closeConfirm);

    const confirmOk = document.getElementById('confirmOk');
    if (confirmOk) {
        confirmOk.addEventListener('click', async () => {
            if (confirmCallback) {
                await confirmCallback();
            }
            closeConfirm();
        });
    }

    document.addEventListener('keydown', (e) => {
        const isCtrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
        if (!isCtrlK) return;
        e.preventDefault();
        const search = document.getElementById('groupsSearchInput');
        if (search) {
            search.focus();
            search.select();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (document.getElementById('groupCropperModal')) {
            document.getElementById('closeGroupCropper')?.click();
            return;
        }
        if (document.getElementById('groupModal')?.classList.contains('active')) closeGroupModal();
        if (document.getElementById('viewGroupModal')?.classList.contains('active')) closeViewModal();
        if (document.getElementById('confirmModal')?.classList.contains('active')) closeConfirm();
        const search = document.getElementById('groupsSearchInput');
        if (search && document.activeElement === search) search.blur();
    });

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            if (await appConfirm('Haqiqatan ham chiqmoqchisiz?')) Auth.logout();
        });
    }
}

// ═══════════════════════════════════════════════════════════
// TOAST
// ═══════════════════════════════════════════════════════════
function showToast(msg, type = 'error') {
    document.querySelectorAll('.custom-toast').forEach(t => t.remove());

    const colors = {
        error: { bg: '#fef2f2', border: '#fecaca', color: '#dc2626', icon: 'fa-exclamation-circle' },
        success: { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46', icon: 'fa-check-circle' },
        info: { bg: '#eff6ff', border: '#bfdbfe', color: '#1e40af', icon: 'fa-info-circle' }
    };
    const c = colors[type] || colors.error;

    const div = document.createElement('div');
    div.className = 'custom-toast';
    div.style.cssText = `
        position: fixed; top: 20px; right: 20px; z-index: 99999;
        padding: 14px 18px; background: ${c.bg};
        border: 1px solid ${c.border}; border-radius: 10px;
        color: ${c.color}; max-width: 400px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.12);
        display: flex; align-items: center; gap: 10px;
        font-size: 0.85rem; font-family: 'Inter', sans-serif;
        animation: toastSlideIn 0.3s ease;
        white-space: pre-line;
    `;
    div.innerHTML = `
        <i class="fas ${c.icon}"></i>
        <span style="flex:1;word-break:break-word;">${escapeHtml(msg)}</span>
        <button onclick="this.parentElement.remove()" style="background:none;border:none;color:${c.color};cursor:pointer;font-size:1.1rem;padding:0 4px;">×</button>
    `;
    document.body.appendChild(div);

    if (!document.getElementById('toastAnimStyle')) {
        const style = document.createElement('style');
        style.id = 'toastAnimStyle';
        style.textContent = `@keyframes toastSlideIn { from { opacity: 0; transform: translateY(-20px); } to { opacity: 1; transform: translateY(0); } }`;
        document.head.appendChild(style);
    }

    setTimeout(() => {
        if (div.parentElement) {
            div.style.opacity = '0';
            div.style.transition = 'opacity 0.3s ease';
            setTimeout(() => div.remove(), 300);
        }
    }, type === 'success' ? 3000 : 5000);
}

// ═══════════════════════════════════════════════════════════
// GLOBAL EXPORTS
// ═══════════════════════════════════════════════════════════
window.openCreateModal = openCreateModal;
window.openEditModal = openEditModal;
window.openViewModal = openViewModal;
window.closeGroupModal = closeGroupModal;
window.closeViewModal = closeViewModal;
window.editFromView = editFromView;
window.confirmDeleteGroup = confirmDeleteGroup;
window.closeDeleteGroupModal = closeDeleteGroupModal;
window.addScheduleRow = addScheduleRow;
window.removeScheduleRow = removeScheduleRow;
window.updateScheduleRow = updateScheduleRow;
window.toggleStudent = toggleStudent;
window.verifyAndSaveTelegram = verifyAndSaveTelegram;
window.deleteTelegram = deleteTelegram;
window.checkWebhookStatus = checkWebhookStatus;
window.handleSendAttendance = handleSendAttendance;
window.handleEditAttendance = handleEditAttendance;
window.showLoadingOverlay = showLoadingOverlay;
window.hideLoadingOverlay = hideLoadingOverlay;
window.loadAttendanceLocks = loadAttendanceLocks;
window.updateTelegramInputPlaceholder = updateTelegramInputPlaceholder;
window.updateSubjectField = updateSubjectField;

console.log('✅ groups.js yuklandi (v9.0 — Theme + Mobil Menyu + Avatar + Ko\'zcha + Dinamik Turi)');
