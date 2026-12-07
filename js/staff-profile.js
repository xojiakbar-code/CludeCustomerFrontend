// ============================================================
// STAFF PROFILE - XODIM PROFILI (TO'LIQ TUZATILGAN v3.1)
// ⭐ Video va GIF avatarlar CHEKSIZ aylanishi (loop)
// ⭐ Davomatda "Tahrirlangan" yozuvini ko'rsatish
// ⭐ ODDIY 2D XARITA (MapLibre GL, rastr plitkalar)
// ⭐ To'lovlar tarixi, davomat tarixi
// ⭐ YANGI: Skeleton Loading (faqat kontent qismi)
// ⭐ YANGI: Glassmorphism xabar (Yuklandi)
// ⭐ Kerak: js/avatar-media.js oldin ulangan bo'lishi shart
// ============================================================

// ============================================================
// GLOBAL O'ZGARUVCHILAR
// ============================================================
let staffId = null;
let currentStaff = null;

// ⭐ XARITA
let map2d = null;
let mapMarker = null;
let userMarker = null;
let userPos = null;
let mapPos = { lat: 41.2995, lng: 69.2401 };
let currentMapType = 'standard';
let searchDebounceTimer = null;
let searchPopup = null;

let tileErrorCount = 0;
let usingFallbackTiles = false;
let tileWarningShown = false;

let staffPaymentsData = [];
let staffAttendanceData = [];
let staffAttendanceFilterDate = new Date().toISOString().split('T')[0];

// ============================================================
// 3D TUGMASINI DARHOL YASHIRISH
// ============================================================
(function hide3DBtnEarly() {
    const hide = () => {
        const btn3d = document.getElementById('mapToggle3D');
        if (btn3d) btn3d.style.display = 'none';
        const divider = document.querySelector('.map-type-divider');
        if (divider) divider.style.display = 'none';
    };
    hide();
    document.addEventListener('DOMContentLoaded', hide);
    window.addEventListener('load', hide);
})();

// ============================================================
// TO'LOV USULLARI
// ============================================================
const PAYMENT_METHODS = {
    cash: { id: 'cash', name: 'Naqd pul', emoji: '💵', icon: 'https://www.gazeta.uz/sp/32221828/img/tild3365-3235-4161-a437-316637323436__banknoti-uzb.png' },
    click: { id: 'click', name: 'Click', emoji: '📱', icon: 'https://minora.uz/images/logo/click-logo.png' },
    paynet: { id: 'paynet', name: 'Paynet', emoji: '💳', icon: 'https://frankfurt.apollo.olxcdn.com/v1/files/qum4yr71mite1-UZ/image' },
    payme: { id: 'payme', name: 'Payme', emoji: '📲', icon: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Paymeuz_logo.png' },
    uzum: { id: 'uzum', name: 'Uzum', emoji: '🟣', icon: 'https://admin.uzum.com/wp-content/uploads/2024/09/og-image.jpg' },
    uzcard: { id: 'uzcard', name: 'Uzcard', emoji: '💳', icon: 'https://bank.uz/upload/yp/static/058/0584015c28a78f817d6385b99ed3680a.jpg' },
    humo: { id: 'humo', name: 'Humo', emoji: '🟠', icon: 'https://payform.global/img/humo.png' },
    visa: { id: 'visa', name: 'Visa', emoji: '💳', icon: 'https://i.pinimg.com/originals/1f/50/0c/1f500cb49b3c529f6a88b9a0fa6070e4.jpg?nii=t' },
    other: { id: 'other', name: 'Boshqa', emoji: '💳', icon: 'https://png.pngtree.com/png-clipart/20211017/original/pngtree-credit-card-vector-illustration-png-image_6857353.png' }
};

// ============================================================
// SVG ICONS
// ============================================================
const SVG_ICONS = {
    phone: '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    salary: '<svg class="icon-svg" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
    calendar: '<svg class="icon-svg" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    clock: '<svg class="icon-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    id: '<svg class="icon-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    monthly: '<svg class="icon-svg icon-monthly" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    yearly: '<svg class="icon-svg icon-yearly" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="3" y1="14" x2="21" y2="14"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    daily: '<svg class="icon-svg icon-daily" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    workDays: '<svg class="icon-svg" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    description: '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>',
    warning: '<svg class="icon-svg icon-warning" viewBox="0 0 24 24"><path d="M12 9v4"/><path d="M12 17h.01"/><circle cx="12" cy="12" r="10"/></svg>',
    check: '<svg class="icon-svg icon-success" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>',
    user: '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    arrowLeft: '<svg class="icon-svg" viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    edit: '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    trash: '<svg class="icon-svg" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    money: '<svg class="icon-svg" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
    search: '<svg class="icon-svg" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    filter: '<svg class="icon-svg" viewBox="0 0 24 24"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>'
};

// ============================================================
// YORDAMCHI FUNKSIYALAR
// ============================================================
function formatMoney(amount) {
    if (!amount && amount !== 0) return '0 so\'m';
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return '0 so\'m';
    return num.toLocaleString('uz-UZ') + ' so\'m';
}

function formatDate(date) {
    if (!date) return '-';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('uz-UZ', {
        year: 'numeric', month: 'long', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

function formatBirthDate(date) {
    if (!date) return '-';
    try {
        const d = new Date(date);
        if (isNaN(d.getTime())) return '-';
        return d.toLocaleDateString('uz-UZ', {
            year: 'numeric', month: 'long', day: 'numeric'
        });
    } catch (error) {
        return '-';
    }
}

function formatDateTimeFull(date) {
    if (!date) return 'Noma\'lum vaqt';
    try {
        const d = new Date(date);
        if (isNaN(d.getTime())) return 'Noma\'lum vaqt';
        return d.toLocaleString('uz-UZ', {
            timeZone: 'Asia/Tashkent',
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: false
        });
    } catch (error) {
        return 'Noma\'lum vaqt';
    }
}

function formatDateUz(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('uz-UZ', {
        year: 'numeric', month: '2-digit', day: '2-digit'
    }).replace(/\//g, '.');
}

function formatMonthName(month) {
    if (!month) return '-';
    const monthNames = {
        '01': 'Yanvar', '02': 'Fevral', '03': 'Mart', '04': 'Aprel',
        '05': 'May', '06': 'Iyun', '07': 'Iyul', '08': 'Avgust',
        '09': 'Sentabr', '10': 'Oktabr', '11': 'Noyabr', '12': 'Dekabr'
    };
    const parts = month.split('-');
    if (parts.length === 2) {
        return (monthNames[parts[1]] || parts[1]) + ' ' + parts[0];
    }
    return month;
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ============================================================
// ⭐ SUPABASE MOSLIGI
// ============================================================
// ID: Supabase UUID yoki eski MongoDB ID
function isValidId(id) {
    return /^([0-9a-f]{24}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(id || '');
}

// Bazadagi kichik harfli nomlarni sahifa kutgan nomlarga o'tkazadi
const FIELD_NAMES = {
    fullname: 'fullName', birthdate: 'birthDate', workdays: 'workDays',
    paidamount: 'paidAmount', lastpayment: 'lastPayment',
    createdat: 'createdAt', updatedat: 'updatedAt',
    paymentmethod: 'paymentMethod', paidat: 'paidAt'
};

function normalizeRow(row) {
    if (!row) return row;
    const result = { ...row };
    Object.entries(FIELD_NAMES).forEach(([from, to]) => {
        if ((result[to] === undefined || result[to] === null) && result[from] !== undefined) {
            result[to] = result[from];
        }
    });
    if (!result._id && result.id) result._id = String(result.id);
    return result;
}

function getProfileAvatarHtml(staff) {
    const initial = (staff.fullName || 'A').charAt(0).toUpperCase();
    const avatar = (staff.avatar || '').trim();

    if (!avatar) {
        return `<span>${initial}</span>`;
    }

    if (/\.(mp4|webm)(\?|#|$)/i.test(avatar)) {
        return `<video src="${avatar}" 
                       autoplay loop muted playsinline preload="auto"
                       class="profile-avatar-img media-loop-video"
                       data-media-loop="video"
                       onloadeddata="this.play().catch(function(){})"
                       onended="this.currentTime=0; this.play().catch(function(){})"
                       style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block;"></video>`;
    }

    if (/\.gif(\?|#|$)/i.test(avatar)) {
        return `<img src="${avatar}" 
                     class="profile-avatar-img media-loop-gif"
                     data-media-loop="gif"
                     data-gif-src="${avatar}"
                     alt="${escapeHtml(staff.fullName)}"
                     onerror="this.parentElement.innerHTML = '<span>${initial.replace(/'/g, "\\'")}</span>';" />`;
    }

    return `<img src="${avatar}" 
                 class="profile-avatar-img" 
                 alt="${escapeHtml(staff.fullName)}"
                 onerror="this.parentElement.innerHTML = '<span>${initial.replace(/'/g, "\\'")}</span>';" />`;
}

function getPaymentStatusClass(status) {
    const map = { 'paid': 'paid', 'pending': 'pending', 'unpaid': 'unpaid', 'failed': 'unpaid' };
    return map[status] || 'unpaid';
}

function formatPaymentStatus(status) {
    const map = {
        'paid': '✅ To\'langan',
        'pending': '⏳ Kutilmoqda',
        'unpaid': '❌ To\'lanmagan',
        'failed': '❌ Bekor qilingan'
    };
    return map[status] || status;
}

function renderPaymentMethodDisplay(methodId) {
    const method = PAYMENT_METHODS[methodId] || PAYMENT_METHODS.cash;
    return `
        <span style="display:inline-flex;align-items:center;gap:6px;font-size:0.75rem;">
            <img src="${method.icon}" 
                 style="width:22px;height:22px;object-fit:contain;border-radius:4px;background:white;padding:2px;border:1px solid var(--border-color);"
                 onerror="this.style.display='none'; this.nextElementSibling.style.display='inline-block';">
            <span style="display:none;font-size:1rem;">${method.emoji}</span>
            <span style="font-weight:500;">${method.name}</span>
        </span>
    `;
}

function toLocalDateTimeString(date) {
    const d = date || new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

const positionLabels = {
    'tozalovchi': 'Tozalovchi', 'tamirlovchi': 'Tamirlovchi',
    'haydovchi': 'Haydovchi', 'oshpaz': 'Oshpaz', 'farrosh': 'Farrosh',
    'qorovul': 'Qorovul', 'ofitsiant': 'Ofitsiant', 'administrator': 'Administrator',
    'buxgalter': 'Buxgalter', 'kotib': 'Kotib', 'menejer': 'Menejer',
    'xodim': 'Xodim', 'mutaxassis': 'Mutaxassis', 'yordamchi': 'Yordamchi'
};

// ============================================================
// TOAST
// ============================================================
function showToast(msg, type) {
    document.querySelectorAll('.custom-toast').forEach(t => t.remove());

    const isMobile = window.innerWidth <= 480;
    const colors = {
        error: { bg: '#fef2f2', border: '#fecaca', color: '#dc2626', icon: 'fa-exclamation-circle' },
        success: { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46', icon: 'fa-check-circle' }
    };
    const c = colors[type] || colors.error;

    const div = document.createElement('div');
    div.className = 'custom-toast';
    div.style.cssText = `
        position: fixed;
        top: ${isMobile ? '70px' : '20px'};
        right: ${isMobile ? '12px' : '20px'};
        left: ${isMobile ? '12px' : 'auto'};
        z-index: 99999;
        padding: 14px 18px;
        background: ${c.bg};
        border: 1px solid ${c.border};
        border-radius: 10px;
        color: ${c.color};
        max-width: ${isMobile ? 'none' : '400px'};
        box-shadow: 0 10px 40px rgba(0,0,0,0.1);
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
        <button onclick="this.parentElement.remove()" style="background: none; border: none; color: ${c.color}; cursor: pointer; font-size: 1.1rem; padding: 0 4px;">×</button>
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

function showError(msg) { showToast(msg, 'error'); }
function showSuccess(msg) { showToast(msg, 'success'); }

// ============================================================
// ⭐ YANGI: SKELETON LOADING FUNKSIYALARI
// ============================================================
function injectProfileSkeletonStyles() {
    if (document.getElementById('profileSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'profileSkeletonStyles';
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
            animation: shimmerProfile 1.5s infinite;
        }
        [data-theme="light"] .skeleton-box::after {
            background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent);
        }
        @keyframes shimmerProfile {
            100% { transform: translateX(100%); }
        }
        .skeleton-profile-header {
            display: flex; gap: 24px; align-items: center;
            padding: 28px 32px; background: var(--bg-card);
            border-radius: 12px; border: 1px solid var(--border-color);
            margin-bottom: 20px;
        }
        .skeleton-circle { width: 90px; height: 90px; border-radius: 50%; }
        .skeleton-section {
            background: var(--bg-card); border-radius: 12px; padding: 20px 24px;
            border: 1px solid var(--border-color); margin-bottom: 20px;
        }
        .skeleton-line { height: 14px; border-radius: 6px; margin-bottom: 10px; }
        .skeleton-input { height: 50px; border-radius: 10px; }
    `;
    document.head.appendChild(style);
}

function showProfileSkeleton() {
    injectProfileSkeletonStyles();

    const container = document.querySelector('.profile-container');
    if (!container) return;

    const elementsToHide = ['profileCard', 'paymentsSection', 'debtsSection', 'staffAttendanceSection', 'mapSection'];
    elementsToHide.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });

    if (document.getElementById('staffProfileSkeleton')) return;

    const skeleton = document.createElement('div');
    skeleton.id = 'staffProfileSkeleton';
    skeleton.style.cssText = 'width: 100%; animation: fadeInSkeleton 0.3s ease;';

    let headerHtml = `
        <div class="skeleton-profile-header">
            <div class="skeleton-box skeleton-circle"></div>
            <div style="flex: 1;">
                <div class="skeleton-box skeleton-line" style="width: 40%; height: 24px; margin-bottom: 12px;"></div>
                <div class="skeleton-box skeleton-line" style="width: 30%;"></div>
                <div style="display: flex; gap: 10px; margin-top: 16px;">
                    <div class="skeleton-box skeleton-line" style="width: 60px; height: 20px; border-radius: 10px;"></div>
                    <div class="skeleton-box skeleton-line" style="width: 80px; height: 20px; border-radius: 10px;"></div>
                </div>
            </div>
            <div style="display: flex; gap: 10px;">
                <div class="skeleton-box" style="width: 100px; height: 38px; border-radius: 8px;"></div>
                <div class="skeleton-box" style="width: 100px; height: 38px; border-radius: 8px;"></div>
            </div>
        </div>
    `;

    let detailsHtml = `
        <div class="skeleton-section" style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px;">
            <div class="skeleton-box skeleton-input"></div>
            <div class="skeleton-box skeleton-input"></div>
            <div class="skeleton-box skeleton-input"></div>
        </div>
    `;

    let sectionsHtml = '';
    for (let i = 0; i < 3; i++) {
        sectionsHtml += `
            <div class="skeleton-section">
                <div class="skeleton-box skeleton-line" style="width: 25%; margin-bottom: 16px;"></div>
                <div class="skeleton-box skeleton-input" style="height: 120px;"></div>
            </div>
        `;
    }

    skeleton.innerHTML = headerHtml + detailsHtml + sectionsHtml;

    if (!document.getElementById('fadeInSkeletonStyle')) {
        const style = document.createElement('style');
        style.id = 'fadeInSkeletonStyle';
        style.textContent = `@keyframes fadeInSkeleton { from { opacity: 0; } to { opacity: 1; } }`;
        document.head.appendChild(style);
    }

    container.appendChild(skeleton);
}

function hideProfileSkeleton() {
    const skeleton = document.getElementById('staffProfileSkeleton');
    if (skeleton) skeleton.remove();

    const elementsToShow = ['profileCard', 'paymentsSection', 'debtsSection', 'staffAttendanceSection', 'mapSection'];
    elementsToShow.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'block';
    });

    // Xarita uchun maxsus resize (skelet yo'qolgach xarita to'liq ochilishi uchun)
    if (map2d) {
        setTimeout(() => {
            map2d.resize();
        }, 100);
    }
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
// ODDIY 2D XARITA (MapLibre GL, rastr plitkalar)
// ============================================================
const DEFAULT_CENTER = [41.2995, 69.2401];

const STYLE_OSM = {
    version: 8,
    sources: {
        base: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            maxzoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }
    },
    layers: [{ id: 'base', type: 'raster', source: 'base' }]
};

const STYLE_CARTO = {
    version: 8,
    sources: {
        base: {
            type: 'raster',
            tiles: [
                'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
                'https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
                'https://c.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png'
            ],
            tileSize: 256,
            maxzoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        }
    },
    layers: [{ id: 'base', type: 'raster', source: 'base' }]
};

const STYLE_SATELLITE = {
    version: 8,
    sources: {
        base: {
            type: 'raster',
            tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
            tileSize: 256,
            maxzoom: 18,
            attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community'
        }
    },
    layers: [{ id: 'base', type: 'raster', source: 'base' }]
};

function getMapStyle(type) {
    if (type === 'satellite') return STYLE_SATELLITE;
    return usingFallbackTiles ? STYLE_CARTO : STYLE_OSM;
}

function circleGeoJSON(lng, lat, radius, steps) {
    const n = steps || 72;
    const coords = [];
    const dLat = radius / 110574;
    const dLng = radius / (111320 * Math.cos(lat * Math.PI / 180));
    for (let i = 0; i <= n; i++) {
        const a = (i / n) * 2 * Math.PI;
        coords.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
    }
    if (coords.length > 0) coords.push(coords[0]);
    return {
        type: 'FeatureCollection',
        features: [{
            type: 'Feature',
            properties: {},
            geometry: { type: 'Polygon', coordinates: [coords] }
        }]
    };
}

function getRadiusValue() {
    const el = document.getElementById('staffRadius');
    let r = el ? parseInt(el.value) : 100;
    if (isNaN(r)) r = 100;
    return Math.min(50000, Math.max(10, r));
}

function createMarkerEl() {
    const el = document.createElement('div');
    el.className = 'staff-pin';
    el.style.width = '44px';
    el.style.height = '54px';
    el.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 54" width="44" height="54" style="filter: drop-shadow(0 4px 10px rgba(0,0,0,0.45)); display:block;">
            <defs>
                <linearGradient id="pinGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#4b4b50"/>
                    <stop offset="100%" stop-color="#0a0a0a"/>
                </linearGradient>
            </defs>
            <path d="M22 2 C12 2 4 10 4 20 C4 34 22 52 22 52 C22 52 40 34 40 20 C40 10 32 2 22 2 Z"
                  fill="url(#pinGrad)" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>
            <circle cx="22" cy="20" r="7" fill="#ffffff" opacity="0.95"/>
        </svg>
    `;
    return el;
}

function createUserDotEl() {
    const el = document.createElement('div');
    el.className = 'user-dot';
    return el;
}

class LocationControl {
    onAdd(map) {
        this._map = map;
        const c = document.createElement('div');
        c.className = 'maplibregl-ctrl maplibregl-ctrl-group';
        const b = document.createElement('button');
        b.type = 'button';
        b.title = 'Joylashuvimni aniqlash';
        b.setAttribute('aria-label', 'Joylashuvimni aniqlash');
        b.innerHTML = '<i class="fas fa-location-crosshairs"></i>';
        b.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            detectUserLocation();
        });
        c.appendChild(b);
        this._container = c;
        return c;
    }
    onRemove() {
        if (this._container && this._container.parentNode) {
            this._container.parentNode.removeChild(this._container);
        }
        this._map = undefined;
    }
}

function ensureOverlayLayers() {
    if (!map2d) return;
    if (!map2d.isStyleLoaded()) return;

    const color = '#007aff';
    const radius = getRadiusValue();
    const geojsonData = circleGeoJSON(mapPos.lng, mapPos.lat, radius);

    try {
        if (map2d.getLayer('radius-fill')) map2d.removeLayer('radius-fill');
        if (map2d.getLayer('radius-line')) map2d.removeLayer('radius-line');
        if (map2d.getLayer('radius-line-glow')) map2d.removeLayer('radius-line-glow');
        if (map2d.getSource('radius-src')) map2d.removeSource('radius-src');

        if (userPos) {
            if (map2d.getLayer('user-acc-fill')) map2d.removeLayer('user-acc-fill');
            if (map2d.getSource('user-acc-src')) map2d.removeSource('user-acc-src');
        }
    } catch(e) {
        console.warn('Overlay tozalashda xatolik:', e);
    }

    map2d.addSource('radius-src', { type: 'geojson', data: geojsonData });

    map2d.addLayer({
        id: 'radius-fill',
        type: 'fill',
        source: 'radius-src',
        paint: { 'fill-color': color, 'fill-opacity': 0.15 }
    });

    map2d.addLayer({
        id: 'radius-line',
        type: 'line',
        source: 'radius-src',
        paint: {
            'line-color': color,
            'line-width': 2.5,
            'line-dasharray': [2, 2],
            'line-opacity': 1
        }
    });

    if (currentMapType === 'satellite') {
        map2d.addLayer({
            id: 'radius-line-glow',
            type: 'line',
            source: 'radius-src',
            paint: {
                'line-color': '#ffffff',
                'line-width': 4.5,
                'line-dasharray': [2, 2],
                'line-opacity': 0.6
            }
        }, 'radius-line');
    }

    if (userPos) {
        const userData = circleGeoJSON(userPos.lng, userPos.lat, userPos.acc || 30);
        map2d.addSource('user-acc-src', { type: 'geojson', data: userData });
        map2d.addLayer({
            id: 'user-acc-fill',
            type: 'fill',
            source: 'user-acc-src',
            paint: { 'fill-color': color, 'fill-opacity': 0.15 }
        });
    }
}

function updateRadiusSource() {
    if (!map2d) return;
    const src = map2d.getSource('radius-src');
    if (src) {
        src.setData(circleGeoJSON(mapPos.lng, mapPos.lat, getRadiusValue()));
    } else {
        ensureOverlayLayers();
    }
}

function handleMapError(e) {
    if (!e) return;
    const isTileError = e.sourceId === 'base' || (e.tile !== undefined) ||
        (e.error && /tile|404|403|429|Failed to fetch|NetworkError|AJAXError/i.test(String(e.error.message || e.error)));
    if (!isTileError) return;

    tileErrorCount++;

    if (tileErrorCount === 6) {
        if (currentMapType === 'standard' && !usingFallbackTiles) {
            usingFallbackTiles = true;
            console.warn('⚠️ OSM plitkalari yuklanmadi, zaxira (CARTO) xaritaga o\'tildi');
            if (map2d) map2d.setStyle(getMapStyle('standard'));
            tileErrorCount = 0;
        } else if (currentMapType === 'satellite') {
            console.warn('⚠️ Sputnik plitkalari yuklanmadi, oddiy xaritaga qaytildi');
            switchMapType('standard');
            if (!tileWarningShown) {
                tileWarningShown = true;
                showError('Sputnik rasmi hozir mavjud emas. Oddiy xarita ko\'rsatilmoqda.');
            }
            tileErrorCount = 0;
        } else if (!tileWarningShown) {
            tileWarningShown = true;
            showError('Xarita plitkalari yuklanmayapti. Internet aloqasini tekshiring.');
        }
    }
}

function initMap(lat, lng, radius) {
    console.log('🗺️ Xarita yaratilmoqda...');

    if (map2d) {
        try { map2d.remove(); } catch (e) { console.warn('Eski xaritani o\'chirishda xatolik:', e); }
        map2d = null;
    }
    mapMarker = null;
    userMarker = null;
    userPos = null;
    currentMapType = 'standard';
    tileErrorCount = 0;
    tileWarningShown = false;

    const mapEl = document.getElementById('staffMap');
    if (!mapEl) return;

    if (typeof maplibregl === 'undefined') {
        console.error('❌ MapLibre kutubxonasi yuklanmagan!');
        mapEl.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-muted);"><p>Xarita kutubxonasi yuklanmadi</p></div>';
        return;
    }

    const safeLat = (typeof lat === 'number' && !isNaN(lat)) ? lat : DEFAULT_CENTER[0];
    const safeLng = (typeof lng === 'number' && !isNaN(lng)) ? lng : DEFAULT_CENTER[1];
    const safeRadius = (typeof radius === 'number' && !isNaN(radius)) ? radius : 100;

    mapPos = { lat: safeLat, lng: safeLng };
    updateInputs(safeLat, safeLng, safeRadius);

    const std = document.getElementById('mapTypeStandard');
    const sat = document.getElementById('mapTypeSatellite');
    const btn3d = document.getElementById('mapToggle3D');
    const divider = document.querySelector('.map-type-divider');
    if (std) std.classList.add('active');
    if (sat) sat.classList.remove('active');
    if (btn3d) btn3d.style.display = 'none';
    if (divider) divider.style.display = 'none';

    try {
        map2d = new maplibregl.Map({
            container: 'staffMap',
            style: getMapStyle('standard'),
            center: [safeLng, safeLat],
            zoom: 16,
            minZoom: 2,
            maxZoom: 19,
            pitch: 0,
            bearing: 0,
            dragRotate: false,
            pitchWithRotate: false,
            touchPitch: false,
            maxPitch: 0,
            renderWorldCopies: false,
            fadeDuration: 150,
            attributionControl: { compact: true }
        });

        map2d.touchZoomRotate.disableRotation();
        map2d.addControl(new LocationControl(), 'bottom-right');
        map2d.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

        map2d.on('load', ensureOverlayLayers);
        map2d.on('style.load', ensureOverlayLayers);
        map2d.on('error', handleMapError);

        mapMarker = new maplibregl.Marker({
            element: createMarkerEl(),
            draggable: true,
            anchor: 'bottom'
        }).setLngLat([safeLng, safeLat]).addTo(map2d);

        mapMarker.on('drag', function() {
            const p = mapMarker.getLngLat();
            setPosition(p.lat, p.lng, false);
        });

        mapMarker.on('dragend', function() {
            const p = mapMarker.getLngLat();
            setPosition(p.lat, p.lng, false);
        });

        map2d.on('click', function(e) {
            setPosition(e.lngLat.lat, e.lngLat.lng, true);
        });

        setupMapTypeSwitcher();
        setupMapSearch();
        setupRadiusListener();

        console.log('✅ Xarita yaratildi');
    } catch (error) {
        console.error('❌ Xarita yaratish xatosi:', error);
        mapEl.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-muted);"><p>Xarita yuklanmadi</p></div>';
    }
}

function setPosition(lat, lng, move) {
    mapPos = { lat: lat, lng: lng };
    if (move && mapMarker) mapMarker.setLngLat([lng, lat]);
    updateRadiusSource();

    const latInput = document.getElementById('staffLatitude');
    const lngInput = document.getElementById('staffLongitude');
    if (latInput) latInput.value = lat.toFixed(6);
    if (lngInput) lngInput.value = lng.toFixed(6);
}

function updateInputs(lat, lng, radius) {
    const latInput = document.getElementById('staffLatitude');
    const lngInput = document.getElementById('staffLongitude');
    const radiusInput = document.getElementById('staffRadius');

    if (latInput) latInput.value = parseFloat(lat).toFixed(6);
    if (lngInput) lngInput.value = parseFloat(lng).toFixed(6);
    if (radiusInput) radiusInput.value = radius;
}

let radiusListenerBound = false;
function setupRadiusListener() {
    const radiusInput = document.getElementById('staffRadius');
    if (!radiusInput || radiusListenerBound) return;
    radiusListenerBound = true;

    radiusInput.addEventListener('input', function() {
        updateRadiusSource();
    });

    radiusInput.addEventListener('blur', function() {
        let radius = parseInt(this.value) || 100;
        if (radius < 10) radius = 10;
        if (radius > 50000) radius = 50000;
        this.value = radius;
        updateRadiusSource();
    });
}

function detectUserLocation() {
    console.log('📍 Joylashuv aniqlanmoqda...');

    if (!navigator.geolocation) {
        showGpsStatus('❌ Brauzeringiz joylashuvni qo\'llab-quvvatlamaydi!', 'error');
        return;
    }

    if (!map2d) {
        showGpsStatus('❌ Xarita yuklanmagan!', 'error');
        return;
    }

    if (window.location.protocol !== 'https:' &&
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1') {
        showGpsStatus('❌ Joylashuv faqat HTTPS orqali ishlaydi!', 'error');
        return;
    }

    showGpsStatus('📍 Joylashuv aniqlanmoqda...', 'loading');

    navigator.geolocation.getCurrentPosition(
        function(position) {
            const userLat = position.coords.latitude;
            const userLng = position.coords.longitude;
            const accuracy = position.coords.accuracy;

            console.log('✅ Joylashuv aniqlandi:', userLat, userLng);

            userPos = { lat: userLat, lng: userLng, acc: accuracy };

            if (userMarker) {
                userMarker.setLngLat([userLng, userLat]);
            } else {
                userMarker = new maplibregl.Marker({ element: createUserDotEl(), anchor: 'center' })
                    .setLngLat([userLng, userLat])
                    .addTo(map2d);
            }

            ensureOverlayLayers();

            new maplibregl.Popup({ offset: 16, closeButton: true })
                .setLngLat([userLng, userLat])
                .setHTML(`
                    <div style="text-align:center;">
                        <strong>📍 Sizning joylashuvingiz</strong><br>
                        <small>${userLat.toFixed(6)}, ${userLng.toFixed(6)}</small>
                    </div>
                `)
                .addTo(map2d);

            map2d.flyTo({ center: [userLng, userLat], zoom: 17, duration: 1000, essential: true });

            showGpsStatus('✅ Joylashuvingiz topildi!', 'success');

            setTimeout(function() {
                if (confirm('📍 Joylashuvingizni xodim manzili sifatida belgilashni xohlaysizmi?')) {
                    setPosition(userLat, userLng, true);
                    showGpsStatus('✅ Joylashuv belgilandi! Saqlash tugmasini bosing.', 'success');
                }
            }, 800);
        },
        function(error) {
            console.error('❌ Joylashuv xatosi:', error);

            let errorMsg = 'Joylashuvni aniqlab bo\'lmadi!';
            if (error.code === error.PERMISSION_DENIED) {
                errorMsg = '❌ Joylashuvga ruxsat berilmadi!';
            } else if (error.code === error.POSITION_UNAVAILABLE) {
                errorMsg = '❌ Joylashuv mavjud emas!';
            } else if (error.code === error.TIMEOUT) {
                errorMsg = '❌ Vaqt tugadi! Qayta urinib ko\'ring.';
            }

            showGpsStatus(errorMsg, 'error');
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
}

function showGpsStatus(message, type) {
    const statusEl = document.getElementById('gpsStatus');
    if (!statusEl) {
        console.log('[GPS]', type, message);
        if (type === 'error') showError(message);
        else if (type === 'success') showSuccess(message);
        return;
    }
    statusEl.textContent = message;
    statusEl.className = 'gps-status show ' + type;

    if (type === 'success') {
        setTimeout(() => statusEl.classList.remove('show'), 4000);
    }
}

let switcherBound = false;
function setupMapTypeSwitcher() {
    if (switcherBound) return;
    switcherBound = true;

    const standardBtn = document.getElementById('mapTypeStandard');
    const satelliteBtn = document.getElementById('mapTypeSatellite');

    if (standardBtn) standardBtn.addEventListener('click', () => switchMapType('standard'));
    if (satelliteBtn) satelliteBtn.addEventListener('click', () => switchMapType('satellite'));
}

function switchMapType(type) {
    if (!map2d || type === currentMapType) return;

    const standardBtn = document.getElementById('mapTypeStandard');
    const satelliteBtn = document.getElementById('mapTypeSatellite');

    if (standardBtn && satelliteBtn) {
        standardBtn.classList.toggle('active', type === 'standard');
        satelliteBtn.classList.toggle('active', type === 'satellite');
    }

    currentMapType = type;
    tileErrorCount = 0;

    map2d.setStyle(getMapStyle(type));

    setTimeout(() => {
        if (map2d && map2d.isStyleLoaded()) {
            ensureOverlayLayers();
        }
    }, 500);
}

let searchBound = false;
function setupMapSearch() {
    if (searchBound) return;
    searchBound = true;

    const searchBtn = document.getElementById('mapSearchBtn');
    const searchInput = document.getElementById('mapSearchInput');

    if (searchBtn) {
        searchBtn.addEventListener('click', function(e) {
            e.preventDefault();
            performSearch();
        });
    }

    if (searchInput) {
        searchInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                performSearch();
            }
        });

        searchInput.addEventListener('input', function() {
            clearTimeout(searchDebounceTimer);
            const query = this.value.trim();
            if (query.length < 3) {
                hideSearchResults();
                return;
            }
            searchDebounceTimer = setTimeout(() => performSearch(), 600);
        });
    }

    document.addEventListener('click', function(e) {
        const results = document.getElementById('mapSearchResults');
        const wrapper = document.querySelector('.map-search-wrapper');
        if (results && wrapper && !wrapper.contains(e.target) && !results.contains(e.target)) {
            hideSearchResults();
        }
    });
}

function performSearch() {
    const searchInput = document.getElementById('mapSearchInput');
    const searchBtn = document.getElementById('mapSearchBtn');
    const resultsEl = document.getElementById('mapSearchResults');

    if (!searchInput || !resultsEl) return;

    const query = searchInput.value.trim();

    if (!query || query.length < 2) {
        showSearchMessage('Iltimos, kamida 2 ta belgi kiriting', 'empty');
        return;
    }

    if (searchBtn) {
        searchBtn.disabled = true;
        searchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Qidirilmoqda...</span>';
    }

    resultsEl.innerHTML = '<div class="map-search-loading"><i class="fas fa-spinner fa-spin"></i> Qidirilmoqda...</div>';
    resultsEl.classList.add('show');

    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&accept-language=uz,ru,en`;

    fetch(url)
        .then(response => response.json())
        .then(data => {
            if (!data || data.length === 0) {
                showSearchMessage('Hech narsa topilmadi.', 'empty');
                return;
            }
            renderSearchResults(data);
        })
        .catch(error => {
            console.error('❌ Qidiruv xatosi:', error);
            showSearchMessage('Qidiruvda xatolik.', 'empty');
        })
        .finally(() => {
            if (searchBtn) {
                searchBtn.disabled = false;
                searchBtn.innerHTML = '<i class="fas fa-search"></i> <span>Qidirish</span>';
            }
        });
}

function renderSearchResults(results) {
    const resultsEl = document.getElementById('mapSearchResults');
    if (!resultsEl) return;

    resultsEl.innerHTML = results.map(item => {
        const name = item.display_name.split(',')[0] || item.display_name;
        const detail = item.display_name.split(',').slice(1).join(',').trim();
        const lat = parseFloat(item.lat);
        const lon = parseFloat(item.lon);

        return `
            <div class="map-search-result-item" 
                 data-lat="${lat}" data-lng="${lon}"
                 data-name="${escapeHtml(name)}">
                <i class="fas fa-map-marker-alt"></i>
                <div class="result-info">
                    <span class="result-name">${escapeHtml(name)}</span>
                    <span class="result-detail">${escapeHtml(detail)}</span>
                </div>
            </div>
        `;
    }).join('');

    resultsEl.querySelectorAll('.map-search-result-item').forEach(item => {
        item.addEventListener('click', function() {
            const lat = parseFloat(this.dataset.lat);
            const lng = parseFloat(this.dataset.lng);
            const name = this.dataset.name;
            goToLocation(lat, lng, name);
            hideSearchResults();
        });
    });
}

function goToLocation(lat, lng, name) {
    if (!map2d) return;

    setPosition(lat, lng, true);

    map2d.flyTo({ center: [lng, lat], zoom: 17, duration: 1000, essential: true });

    if (searchPopup) {
        try { searchPopup.remove(); } catch (e) {}
    }

    searchPopup = new maplibregl.Popup({ offset: [0, -50], closeButton: true })
        .setLngLat([lng, lat])
        .setHTML(`<strong>${escapeHtml(name)}</strong><br><small>${lat.toFixed(6)}, ${lng.toFixed(6)}</small>`)
        .addTo(map2d);
}

function showSearchMessage(message, type) {
    const resultsEl = document.getElementById('mapSearchResults');
    if (!resultsEl) return;
    resultsEl.innerHTML = `<div class="map-search-${type}">${message}</div>`;
    resultsEl.classList.add('show');
}

function hideSearchResults() {
    const resultsEl = document.getElementById('mapSearchResults');
    if (resultsEl) resultsEl.classList.remove('show');
}

async function saveMapLocation() {
    const latInput = document.getElementById('staffLatitude');
    const lngInput = document.getElementById('staffLongitude');
    const radiusInput = document.getElementById('staffRadius');
    const saveBtn = document.getElementById('saveMapBtn');
    const statusEl = document.getElementById('mapSaveStatus');

    if (!latInput || !lngInput || !radiusInput) return;

    const latitude = parseFloat(latInput.value);
    const longitude = parseFloat(lngInput.value);
    const radius = parseInt(radiusInput.value) || 100;

    if (isNaN(latitude) || isNaN(longitude)) {
        showMapStatus('❌ Kenglik yoki uzunlik xato!', 'error');
        return;
    }

    if (latitude < -90 || latitude > 90) {
        showMapStatus('❌ Kenglik -90 va 90 orasida!', 'error');
        return;
    }

    if (longitude < -180 || longitude > 180) {
        showMapStatus('❌ Uzunlik -180 va 180 orasida!', 'error');
        return;
    }

    if (radius < 10 || radius > 50000) {
        showMapStatus('❌ Radius 10-50000 metr!', 'error');
        return;
    }

    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';
    }

    showMapStatus('⏳ Saqlanmoqda...', 'loading');

    try {
        const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        const baseUrl = window.__API_BASE_URL__ || (typeof API !== 'undefined' ? API.baseURL : '');

        const response = await fetch(baseUrl + '/api/staff/' + staffId + '/location', {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ latitude, longitude, radius })
        });

        const data = await response.json();

        if (data.success) {
            showMapStatus('✅ Manzil saqlandi!', 'success');
            if (currentStaff) {
                currentStaff.location = { latitude, longitude, radius };
            }
        } else {
            showMapStatus('❌ ' + (data.message || 'Xatolik!'), 'error');
        }
    } catch (error) {
        console.error('❌ Saqlash xatosi:', error);
        showMapStatus('❌ Tarmoq xatosi!', 'error');
    } finally {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
        }
        setTimeout(() => {
            if (statusEl) statusEl.style.display = 'none';
        }, 3000);
    }
}

function showMapStatus(message, type) {
    const statusEl = document.getElementById('mapSaveStatus');
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.className = 'map-save-status ' + type;
    statusEl.style.display = 'inline-flex';
}

// ============================================================
// DAVOMAT
// ============================================================
async function loadStaffAttendance(date = null) {
    try {
        const container = document.getElementById('staffAttendanceList');
        if (!container) return;

        container.innerHTML = `
            <div class="empty-state">
                <div class="loading-spinner"></div>
                <p>Yuklanmoqda...</p>
            </div>
        `;

        const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        const baseUrl = window.__API_BASE_URL__ || (typeof API !== 'undefined' ? API.baseURL : '');

        const params = new URLSearchParams();
        if (date) params.append('date', date);
        params.append('limit', '100');

        const url = `${baseUrl}/api/staff/${staffId}/attendance?${params.toString()}`;

        console.log('📅 Davomat yuklanmoqda:', url);

        const response = await fetch(url, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();
        console.log('📥 Davomat javobi:', data);

        if (data.success) {
            staffAttendanceData = (data.data || []).map(normalizeRow);
            renderStaffAttendance(staffAttendanceData, data.stats);
        } else {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-circle" style="color: var(--color-danger);"></i>
                    <p>${data.message || 'Ma\'lumot yuklanmadi'}</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('❌ Davomat yuklash xatosi:', error);
        const container = document.getElementById('staffAttendanceList');
        if (container) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-circle" style="color: var(--color-danger);"></i>
                    <p>Tarmoq xatosi!</p>
                </div>
            `;
        }
    }
}

function renderStaffAttendance(attendances, stats) {
    const container = document.getElementById('staffAttendanceList');
    const statsContainer = document.getElementById('staffAttendanceStats');
    if (!container) return;

    if (statsContainer && stats) {
        statsContainer.style.display = 'grid';
        document.getElementById('staffAttPresent').textContent = stats.present || 0;
        document.getElementById('staffAttReason').textContent = stats.absent_reason || 0;
        document.getElementById('staffAttAbsent').textContent = stats.absent || 0;
        document.getElementById('staffAttPercent').textContent = (stats.percent || 0) + '%';
    }

    if (!attendances || attendances.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-times"></i>
                <p>Davomat ma'lumotlari mavjud emas</p>
                <p style="font-size:0.75rem;margin-top:6px;color:var(--text-muted);">
                    ${staffAttendanceFilterDate ? formatDateUz(staffAttendanceFilterDate) : 'Oxirgi 30 kun'} uchun
                </p>
            </div>
        `;
        return;
    }

    const statusIcons = {
        present: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
        </svg>`,
        absent_reason: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>`,
        absent: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="15" y1="9" x2="9" y2="15"/>
            <line x1="9" y1="9" x2="15" y2="15"/>
        </svg>`
    };

    const statusLabels = {
        present: 'Keldi',
        absent_reason: 'Sababli',
        absent: 'Kelmadi'
    };

    const statusClasses = {
        present: 'present',
        absent_reason: 'reason',
        absent: 'absent'
    };

    const dayNames = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];

    container.innerHTML = attendances.map(att => {
        const status = att.attendance || 'not_marked';
        const statusClass = statusClasses[status] || 'not-marked';
        const statusLabel = statusLabels[status] || 'Belgilanmagan';
        const statusIcon = statusIcons[status] || '';

        const dateObj = new Date(att.date);
        const dayName = dayNames[dateObj.getDay()];
        const dateDisplay = att.date ? att.date.split('-').reverse().join('.') : '-';

        let isEdited = false;
        if (att.updatedAt && att.createdAt) {
            if (new Date(att.updatedAt).getTime() - new Date(att.createdAt).getTime() > 2000) isEdited = true;
        }
        const editedText = isEdited ? '<span style="font-size:0.65rem;color:#ff9500;background:rgba(255,149,0,0.1);padding:2px 6px;border-radius:6px;margin-left:6px;"><i class="fas fa-pen"></i> Tahrirlangan</span>' : '';

        const reasonHtml = att.reason
            ? `<div class="attendance-history-reason">
                   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                       <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v16z"/>
                   </svg>
                   ${escapeHtml(att.reason)}
               </div>`
            : '';

        return `
            <div class="attendance-history-item ${statusClass}">
                <div class="attendance-history-left">
                    <div class="attendance-history-date">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                            <line x1="16" y1="2" x2="16" y2="6"/>
                            <line x1="8" y1="2" x2="8" y2="6"/>
                            <line x1="3" y1="10" x2="21" y2="10"/>
                        </svg>
                        ${dateDisplay}
                        <span class="attendance-history-day">(${dayName})</span> ${editedText}
                    </div>
                    ${reasonHtml}
                </div>
                <div class="attendance-history-status">
                    <span class="att-status-badge ${statusClass}">
                        ${statusIcon}
                        ${statusLabel}
                    </span>
                </div>
            </div>
        `;
    }).join('');
}

function setupAttendanceFilter() {
    const dateInput = document.getElementById('attendanceDateFilter');
    const filterBtn = document.getElementById('filterAttendanceBtn');
    const resetBtn = document.getElementById('resetAttendanceBtn');

    if (!dateInput || !filterBtn || !resetBtn) return;

    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
    staffAttendanceFilterDate = today;

    function openNativeDatePicker() {
        if (typeof dateInput.showPicker === 'function') {
            try { dateInput.showPicker(); } catch (e) { dateInput.focus(); }
        } else {
            dateInput.focus();
        }
    }

    dateInput.addEventListener('click', openNativeDatePicker);
    dateInput.addEventListener('focus', openNativeDatePicker);

    dateInput.addEventListener('change', function() {
        if (dateInput.value) {
            staffAttendanceFilterDate = dateInput.value;
        }
    });

    filterBtn.addEventListener('click', () => {
        if (!dateInput.value) {
            showError('Iltimos, avval sanani tanlang!');
            openNativeDatePicker();
            return;
        }
        staffAttendanceFilterDate = dateInput.value;
        loadStaffAttendance(staffAttendanceFilterDate);
    });

    resetBtn.addEventListener('click', () => {
        const t = new Date().toISOString().split('T')[0];
        dateInput.value = t;
        staffAttendanceFilterDate = t;
        loadStaffAttendance(t);
    });

    dateInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            staffAttendanceFilterDate = dateInput.value;
            loadStaffAttendance(staffAttendanceFilterDate);
        }
    });
}

// ============================================================
// TO'LOVLAR
// ============================================================
async function loadStaffPayments() {
    try {
        console.log('📡 To\'lovlar yuklanmoqda:', staffId);

        const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        const baseUrl = window.__API_BASE_URL__ || (typeof API !== 'undefined' ? API.baseURL : '');

        const response = await fetch(baseUrl + '/api/staff/' + staffId + '/payments', {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            console.warn('⚠️ To\'lovlar endpoint javob bermadi:', response.status);
            staffPaymentsData = [];
            renderPaymentsSection();
            return;
        }

        const data = await response.json();

        if (data.success && Array.isArray(data.data)) {
            staffPaymentsData = data.data.map(normalizeRow);
        } else {
            staffPaymentsData = [];
        }

        renderPaymentsSection();
    } catch (error) {
        console.error('❌ To\'lovlarni yuklash xatosi:', error);
        staffPaymentsData = [];
        renderPaymentsSection();
    }
}

function renderPaymentsSection() {
    const container = document.getElementById('paymentsSection');
    if (!container) return;

    const totalPaid = staffPaymentsData
        .filter(p => p.status === 'paid')
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const totalPending = staffPaymentsData
        .filter(p => p.status === 'pending')
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const totalUnpaid = staffPaymentsData
        .filter(p => p.status === 'unpaid' || p.status === 'failed')
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const monthlySalary = currentStaff?.salary || 0;
    const paidAmount = currentStaff?.paidAmount || 0;
    const remaining = Math.max(0, monthlySalary - paidAmount);

    let html = `
       
        <div
            <div class="payments-header-left">
                <span class="payments-title">To'lovlar tarixi</span>
                <span class="payments-count">(${staffPaymentsData.length} ta)</span>
            </div>
        </div>

        <div class="payments-stats-grid">
            <div class="payment-stat-card">
                <div class="stat-icon-payment paid">
                    <i class="fas fa-check-circle"></i>
                </div>
                <div class="stat-info-payment">
                    <div class="stat-label-payment">To'langan</div>
                    <div class="stat-value-payment paid">${formatMoney(totalPaid)}</div>
                </div>
            </div>
            <div class="payment-stat-card">
                <div class="stat-icon-payment pending">
                    <i class="fas fa-clock"></i>
                </div>
                <div class="stat-info-payment">
                    <div class="stat-label-payment">Kutilmoqda</div>
                    <div class="stat-value-payment pending">${formatMoney(totalPending)}</div>
                </div>
            </div>
            <div class="payment-stat-card">
                <div class="stat-icon-payment unpaid">
                    <i class="fas fa-times-circle"></i>
                </div>
                <div class="stat-info-payment">
                    <div class="stat-label-payment">To'lanmagan</div>
                    <div class="stat-value-payment unpaid">${formatMoney(totalUnpaid)}</div>
                </div>
            </div>
            <div class="payment-stat-card">
                <div class="stat-icon-payment remaining">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <div class="stat-info-payment">
                    <div class="stat-label-payment">Qolgan qarz</div>
                    <div class="stat-value-payment remaining">${formatMoney(remaining)}</div>
                </div>
            </div>
        </div>
    `;

    if (staffPaymentsData.length === 0) {
        html += `
            <div class="payments-empty">
                <i class="fas fa-money-bill-wave"></i>
                <p>To'lovlar mavjud emas</p>
            </div>
        `;
    } else {
        html += `<div class="payments-list">`;

        staffPaymentsData.forEach((payment) => {
            const amount = Number(payment.amount) || 0;
            const status = payment.status || 'unpaid';
            const statusClass = getPaymentStatusClass(status);
            const statusLabel = formatPaymentStatus(status);
            const methodDisplay = renderPaymentMethodDisplay(payment.paymentMethod);
            const month = payment.month || '-';
            const monthFormatted = formatMonthName(month);
            const paidAt = payment.paidAt ? formatDateTimeFull(payment.paidAt) : formatDateTimeFull(payment.createdAt);
            const note = payment.note || '';

            html += `
                <div class="payment-item-full">
                    <div class="payment-info">
                        <span class="payment-name">${formatMoney(amount)}</span>
                        <span class="payment-date">
                            <i class="fas fa-calendar-alt"></i> ${monthFormatted}
                            <span style="margin:0 6px;color:var(--text-muted);">•</span>
                            ${methodDisplay}
                            <span style="margin:0 6px;color:var(--text-muted);">•</span>
                            <i class="fas fa-clock"></i> ${paidAt}
                        </span>
                        ${note ? `<span style="font-size:0.72rem;color:var(--text-muted);margin-top:4px;"><i class="fas fa-comment"></i> ${escapeHtml(note)}</span>` : ''}
                    </div>
                    <div class="payment-amount-box">
                        <span class="payment-status-badge ${statusClass}">${statusLabel}</span>
                    </div>
                </div>
            `;
        });

        html += `</div>`;
    }

    container.innerHTML = html;
}

// ============================================================
// PROFILNI RENDER QILISH
// ============================================================
function renderProfile(staff) {
    const container = document.getElementById('profileCard');
    document.getElementById('profileName').textContent = staff.fullName || 'Xodim';

    const salary = staff.salary || 0;
    const yearly = salary * 12;
    const daily = Math.round(salary / 30);
    const paidAmount = staff.paidAmount || 0;
    const remaining = Math.max(0, salary - paidAmount);

    const statusMap = {
        'active': { class: 'status-active', label: 'Faol' },
        'inactive': { class: 'status-inactive', label: 'Faol emas' },
        'frozen': { class: 'status-frozen', label: 'Muzlatilgan' }
    };
    const statusInfo = statusMap[staff.status] || statusMap.inactive;

    let genderHtml = '';
    if (staff.gender) {
        const genderMap = {
            'erkak': { class: 'gender-male', label: 'Erkak' },
            'ayol': { class: 'gender-female', label: 'Ayol' }
        };
        const genderInfo = genderMap[staff.gender.toLowerCase()] || null;
        if (genderInfo) {
            genderHtml = `<span class="badge-item ${genderInfo.class}">${SVG_ICONS.user} ${genderInfo.label}</span>`;
        } else {
            genderHtml = `<span class="badge-item" style="background:var(--bg-hover);">${escapeHtml(staff.gender)}</span>`;
        }
    }

    const birthDateDisplay = formatBirthDate(staff.birthDate);

    let workDaysHtml = '';
    if (staff.workDays && Array.isArray(staff.workDays) && staff.workDays.length > 0) {
        const days = staff.workDays.map(day => `
            <div class="work-day-item">
                <span class="day-name">${day.day || '-'}</span>
                <span>
                    <span class="day-time">${day.startTime || '-'} — ${day.endTime || '-'}</span>
                    ${day.subject ? `<span class="day-subject">| ${escapeHtml(day.subject)}</span>` : ''}
                </span>
            </div>
        `).join('');
        workDaysHtml = `
            <div class="work-days-section">
                <div class="section-title">${SVG_ICONS.workDays} Ish kunlari</div>
                ${days}
            </div>
        `;
    } else {
        workDaysHtml = `
            <div class="work-days-section">
                <div class="section-title">${SVG_ICONS.workDays} Ish kunlari</div>
                <div class="work-day-item">
                    <span class="day-name" style="color:var(--text-muted);">Ish kunlari belgilanmagan</span>
                </div>
            </div>
        `;
    }

    let descriptionHtml = '';
    if (staff.description && staff.description.trim() !== '' && staff.description !== 'null' && staff.description !== 'undefined') {
        descriptionHtml = `
            <div class="description-section">
                <div class="section-title">${SVG_ICONS.description} Qisqacha tavsif</div>
                <div class="desc-text">${escapeHtml(staff.description)}</div>
            </div>
        `;
    } else {
        descriptionHtml = `
            <div class="description-section">
                <div class="section-title">${SVG_ICONS.description} Qisqacha tavsif</div>
                <div class="desc-text empty">Tavsif kiritilmagan</div>
            </div>
        `;
    }

    container.innerHTML = `
        <div class="profile-header">
            <div class="profile-avatar" id="profileAvatarClickable" title="Rasm yuklash uchun bosing">
                ${getProfileAvatarHtml(staff)}
                <div class="avatar-upload-overlay">
                    <i class="fas fa-camera"></i>
                    <span>Rasm</span>
                </div>
            </div>
            <div class="profile-info">
                <h2>${escapeHtml(staff.fullName || '-')}</h2>
                <div class="position-text">${positionLabels[staff.position] || staff.position || '-'}</div>
                <div class="profile-badges">
                    <span class="badge-item ${statusInfo.class}">${statusInfo.label}</span>
                    ${genderHtml}
                    ${staff._id ? `<span class="badge-item" style="background:var(--bg-hover); color:var(--text-muted); font-size:0.6rem;">${SVG_ICONS.id} ${staff._id.slice(-6)}</span>` : ''}
                </div>
            </div>
            <div class="profile-actions">
                <a href="staff.html" class="btn-action btn-back">${SVG_ICONS.arrowLeft} Orqaga</a>
                <a href="staff-add.html?id=${staff._id}" class="btn-action btn-edit">${SVG_ICONS.edit} Tahrirlash</a>
                <button class="btn-action btn-delete" onclick="deleteStaff('${staff._id}')">${SVG_ICONS.trash} O'chirish</button>
            </div>
        </div>

        <div class="details-grid">
            <div class="detail-item">
                <div class="detail-label">${SVG_ICONS.phone} Telefon</div>
                <div class="detail-value">${escapeHtml(staff.phone || '-')}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">${SVG_ICONS.salary} Oylik maosh</div>
                <div class="detail-value" style="color: var(--color-success);">${formatMoney(salary)}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">${SVG_ICONS.calendar} Tug'ilgan sana</div>
                <div class="detail-value">${birthDateDisplay}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">${SVG_ICONS.clock} Qo'shilgan sana</div>
                <div class="detail-value">${formatDate(staff.createdAt)}</div>
            </div>
            <div class="detail-item" style="grid-column: 1 / -1;">
                <div class="detail-label">${SVG_ICONS.id} ID</div>
                <div class="detail-value id-value">${staff._id || '-'}</div>
            </div>
        </div>

        <div class="salary-breakdown">
            <div class="section-title">${SVG_ICONS.salary} Maosh tafsilotlari</div>
            <div class="salary-row">
                <span class="row-label">${SVG_ICONS.monthly} Oylik</span>
                <span class="row-value monthly">${formatMoney(salary)}</span>
            </div>
            <div class="salary-row">
                <span class="row-label">${SVG_ICONS.yearly} Yillik</span>
                <span class="row-value yearly">${formatMoney(yearly)}</span>
            </div>
            <div class="salary-row">
                <span class="row-label">${SVG_ICONS.daily} Kunlik (30 kun)</span>
                <span class="row-value daily">${formatMoney(daily)}</span>
            </div>
            <div class="salary-row" style="border-top: 1px solid var(--border-color); margin-top: 8px; padding-top: 8px;">
                <span class="row-label">${SVG_ICONS.check} To'langan</span>
                <span class="row-value" style="color: var(--color-success);">${formatMoney(paidAmount)}</span>
            </div>
            <div class="salary-row">
                <span class="row-label">${SVG_ICONS.warning} Qolgan qarz</span>
                <span class="row-value" style="color: ${remaining > 0 ? 'var(--color-danger)' : 'var(--color-success)'};">${formatMoney(remaining)}</span>
            </div>
        </div>

        ${workDaysHtml}
        ${descriptionHtml}
    `;

    // ⭐ VIDEO VA GIF'LARNI CHEKSIZ AYLANTIRISH
    if (window.MediaLoop) {
        MediaLoop.scan(container);
    }

    const avatarEl = document.getElementById('profileAvatarClickable');
    if (avatarEl) {
        avatarEl.addEventListener('click', function() {
            openAvatarModal(staff);
        });
    }

    const location = staff.location || {};
    const lat = (typeof location.latitude === 'number' && !isNaN(location.latitude)) ? location.latitude : DEFAULT_CENTER[0];
    const lng = (typeof location.longitude === 'number' && !isNaN(location.longitude)) ? location.longitude : DEFAULT_CENTER[1];
    const radius = (typeof location.radius === 'number' && !isNaN(location.radius)) ? location.radius : 100;

    setTimeout(() => {
        initMap(lat, lng, radius);
    }, 200);
}

function openAvatarModal(staff) {
    const oldModal = document.getElementById('avatarUploadModal');
    if (oldModal) oldModal.remove();

    if (typeof AvatarUpload === 'undefined') {
        showError('Rasm yuklash moduli yuklanmagan!');
        return;
    }

    AvatarUpload.open('staff', staff._id, staff.avatar || null);
}

// ============================================================
// ASOSIY YUKLASH (Skelet va Glass xabar bilan)
// ============================================================
async function loadStaffProfile(id) {
    showProfileSkeleton(); // ⭐ Skeletni ko'rsatish

    try {
        console.log('📡 Staff ma\'lumotlarini yuklash:', id);

        const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        const baseUrl = window.__API_BASE_URL__ || (typeof API !== 'undefined' ? API.baseURL : '');

        const response = await fetch(baseUrl + '/api/staff/' + id, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (data.success && data.data) {
            currentStaff = normalizeRow(data.data);
            renderProfile(currentStaff);
            await loadStaffPayments();

            setupAttendanceFilter();
            await loadStaffAttendance(staffAttendanceFilterDate);

            // ⭐ Skeletni yashirish va xabar berish
            hideProfileSkeleton();
            showGlassToast('Xodim profili yuklandi');

        } else {
            hideProfileSkeleton();
            showError(data.message || 'Xodim topilmadi!');
            setTimeout(() => window.location.href = 'staff.html', 2000);
        }
    } catch (error) {
        console.error('❌ Staff profil yuklash xatosi:', error);
        hideProfileSkeleton();
        showError('Server xatosi!');
        document.getElementById('profileCard').innerHTML = `
            <div class="empty-state">
                <div class="loading-spinner"></div>
                <p>Xodim ma'lumotlari yuklanmadi</p>
            </div>
        `;
    }
}

async function deleteStaff(id) {
    if (!confirm('Haqiqatan ham bu xodimni o\'chirmoqchimisiz?')) return;

    try {
        const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        const baseUrl = window.__API_BASE_URL__ || (typeof API !== 'undefined' ? API.baseURL : '');

        const response = await fetch(baseUrl + '/api/staff/' + id, {
            method: 'DELETE',
            headers: { 'Authorization': 'Bearer ' + token }
        });

        const result = await response.json();

        if (result.success) {
            showSuccess('Xodim o\'chirildi!');
            setTimeout(() => window.location.href = 'staff.html', 1000);
        } else {
            showError(result.message || 'Xatolik!');
        }
    } catch (error) {
        showError('Server xatosi!');
    }
}

// ============================================================
// DOMContentLoaded
// ============================================================
document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    const user = Auth.getUser();
    if (user) {
        document.getElementById('userName').textContent = user.fullName || 'Admin';
        document.getElementById('userInitial').textContent = Auth.getUserInitial();
    }

    const themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn) {
        themeBtn.addEventListener('click', function() {
            const html = document.documentElement;
            const newTheme = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            html.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);

            const moon = themeBtn.querySelector('.moon-icon');
            const sun = themeBtn.querySelector('.sun-icon');
            if (newTheme === 'dark') {
                if (moon) moon.style.display = 'none';
                if (sun) sun.style.display = 'block';
            } else {
                if (moon) moon.style.display = 'block';
                if (sun) sun.style.display = 'none';
            }
        });
    }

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

    const saveMapBtn = document.getElementById('saveMapBtn');
    if (saveMapBtn) {
        saveMapBtn.addEventListener('click', saveMapLocation);
    }

    const params = new URLSearchParams(window.location.search);
    staffId = params.get('id');

    if (!staffId) {
        showError('Xodim ID topilmadi!');
        setTimeout(() => window.location.href = 'staff.html', 2000);
        return;
    }

    if (!isValidId(staffId)) {
        showError('Noto\'g\'ri xodim ID!');
        setTimeout(() => window.location.href = 'staff.html', 2000);
        return;
    }

    loadStaffProfile(staffId);

    let resizeTimeout;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            if (map2d) map2d.resize();
        }, 250);
    });

    window.addEventListener('orientationchange', function() {
        setTimeout(() => {
            if (map2d) map2d.resize();
        }, 300);
    });
});

console.log('✅ staff-profile.js yuklandi (Skelet va Glass xabar bilan)');

// ============================================================
// STAFF PAYROLL - XODIM MAOSH PROFILI (YANGILANGAN)
// ⭐ Jonli hisob-kitob va qarzlarni ko'rsatish
// ============================================================
(function initStaffPayrollProfile(){
 async function refresh(){if(!currentStaff||!staffId)return;const payRes=await API.getStaffPayments(staffId);const payments=payRes.data||payRes||[];const status=PayrollEngine.calculateCycleStatus(currentStaff,payments,Date.now(),'staff');const profile=document.getElementById('profileCard');if(profile){let live=profile.querySelector('[data-payroll-live]');if(!live){live=document.createElement('div');live.setAttribute('data-payroll-live','');live.style.cssText='margin-top:12px;padding:10px;border-radius:10px;background:var(--bg-hover);';profile.appendChild(live);}live.innerHTML=`<strong>${currentStaff.salaryType||currentStaff.salarytype||'monthly'} · ${currentStaff.paymentTiming||currentStaff.paymenttiming||'end'}</strong><br>Keyingi: ${status.nextDueAt?PayrollEngine.formatCountdown(status.msUntilNextDue):'—'} ${status.dueCount?`<span style="color:#fff;background:#ef4444;border-radius:999px;padding:2px 8px">${status.dueCount} ta to'lov vaqti kelgan</span>`:''}`;}const box=document.getElementById('staffDebtsList');if(box){box.innerHTML=`<b>Jami qarz: ${status.totalDebt.toLocaleString('uz-UZ')} so'm · ${status.dueCount} ta davr</b>`+(status.periods.filter(p=>p.debt>0).map(p=>`<div style="padding:10px;border-bottom:1px solid var(--border-color)">${p.periodLabel} — Belgilangan: ${p.expected.toLocaleString('uz-UZ')}, To'langan: ${p.paid.toLocaleString('uz-UZ')}, Qarz: ${p.debt.toLocaleString('uz-UZ')} <button type="button" onclick="API.createStaffPayment('${staffId}',{amount:${p.debt},month:'${p.periodLabel}',paymentMethod:'cash',status:'paid'}).then(()=>window.dispatchEvent(new CustomEvent('crm:payroll-updated')))" >To'lash</button></div>`).join('')||'<p>Qarzdorlik yo‘q</p>');}}
 refresh();setInterval(refresh,1000);
})();
