// ============================================================
// DASHBOARD - ADMIN-CUSTOMER (TO'LIQ TUZATILGAN v3.2)
// ⭐ TUZATILDI: 8s timeout -> 25s + avtomatik retry (Render cold start)
// ⭐ TUZATILDI: Mobil/planshet uchun moslashuvchan Skeleton
// ⭐ TUZATILDI: Glassmorphism toast (success / error rang va ikonka)
// ⭐ TUZATILDI: Chart xavfsiz render + theme almashganda rang yangilanishi
// ============================================================

let dashboardLoaded = false;
let refreshInterval = null;
let notificationCheckInterval = null;
let profileCheckInterval = null;
let subscriptionUpdateInterval = null;
let lastUnreadCount = 0;
let audioContext = null;
let soundEnabled = true;
let notificationRetryCount = 0;
const maxNotificationRetry = 3;

// ⭐ SO'ROV HOLATI VA CACHE
let cachedStats = null;
let statsCacheTime = 0;
const CACHE_DURATION = 30000;
let isStatsLoading = false;
let isNotificationsLoading = false;
let initialLoadRetryTimer = null;

// ⭐ CHART
let dashboardChart = null;
let themeObserver = null;

// ============================================================
// OVOZ YARATISH
// ============================================================
function createNotificationSound() {
    try {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
        if (audioContext.state === 'closed') {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        const now = audioContext.currentTime;
        const osc1 = audioContext.createOscillator();
        const gain1 = audioContext.createGain();
        osc1.connect(gain1);
        gain1.connect(audioContext.destination);
        osc1.frequency.value = 880;
        osc1.type = 'sine';
        gain1.gain.setValueAtTime(0.25, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc1.start(now);
        osc1.stop(now + 0.2);

        const osc2 = audioContext.createOscillator();
        const gain2 = audioContext.createGain();
        osc2.connect(gain2);
        gain2.connect(audioContext.destination);
        osc2.frequency.value = 1100;
        osc2.type = 'sine';
        gain2.gain.setValueAtTime(0.2, now + 0.15);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc2.start(now + 0.15);
        osc2.stop(now + 0.35);

        return true;
    } catch (e) {
        return false;
    }
}

function playNotificationSound() {
    if (!soundEnabled) return;
    if (createNotificationSound()) return;
    setTimeout(function () {
        createNotificationSound();
    }, 100);
}

function initAudio() {
    if (audioContext) return;
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
    } catch (e) {}
}

// ============================================================
// SKELETON LOADING FUNKSIYALARI
// ============================================================
function injectSkeletonStyles() {
    if (document.getElementById('skeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'skeletonStyles';
    // O'lchamlar dashboard.html dagi real bloklardan olingan:
    // stats margin-top:16/padding:0 32, karta padding:18 20 (balandlik ~100),
    // chart karta padding:20 24 + header + 280 konteyner, obuna karta
    // padding:12 16 + 4 ta sub-item. skeleton.css dagi umumiy !important
    // qoidalar bu sahifaga mos kelmagani uchun #dashboardSkeleton bilan
    // aniqroq yozildi (shared CSS tuzatilsa, !important lar olib tashlanadi).
    style.textContent = `
        #dashboardSkeleton.dashboard-skeleton-wrap {
            padding: 16px 32px 16px !important;
            margin-top: 0 !important;
            box-sizing: border-box;
        }
        #dashboardSkeleton .skeleton-stats-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            gap: 16px !important;
            margin-bottom: 16px;
        }
        #dashboardSkeleton .skeleton-sub-card {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
            gap: 10px !important;
            padding: 12px 16px;
            border-radius: 12px;
            border: 1px solid var(--border-color);
            background: var(--g-card-bg, var(--bg-card));
            box-sizing: border-box;
        }
        .skeleton-box {
            background: var(--bg-hover, #2c2c2e);
            border-radius: 12px;
            position: relative;
            overflow: hidden;
        }
        .skeleton-box::after {
            content: "";
            position: absolute;
            top: 0; right: 0; bottom: 0; left: 0;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent);
            transform: translateX(-100%);
            animation: shimmer 1.5s infinite;
        }
        [data-theme="light"] .skeleton-box::after {
            background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent);
        }
        @keyframes shimmer {
            100% { transform: translateX(100%); }
        }
        #dashboardSkeleton .skeleton-card {
            height: 100px;
            border-radius: 12px;
            display: flex;
            padding: 18px 20px !important;
            align-items: center;
            gap: 14px;
            border: 1px solid var(--border-color);
            background: var(--g-card-bg, var(--bg-card));
            box-sizing: border-box;
        }
        #dashboardSkeleton .skeleton-circle {
            width: 44px;
            height: 44px;
            border-radius: 10px;
            flex-shrink: 0;
        }
        .skeleton-line {
            height: 12px;
            border-radius: 6px;
            margin-bottom: 8px;
        }
        #dashboardSkeleton .skeleton-chart {
            height: 354px !important;
            border-radius: 12px;
            border: 1px solid var(--border-color);
            background: var(--g-card-bg, var(--bg-card));
            display: flex;
            flex-direction: column;
            padding: 20px 24px;
            margin-bottom: 16px;
            box-sizing: border-box;
        }
        #dashboardSkeleton .skeleton-chart-head {
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 8px;
            margin-bottom: 16px;
            min-height: 18px;
        }
        #dashboardSkeleton .skeleton-chart-body {
            flex: 1;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        #dashboardSkeleton .skeleton-donut {
            width: 150px !important;
            height: 150px !important;
            border-radius: 50%;
            border: 20px solid var(--bg-hover);
            box-sizing: border-box;
        }
        #dashboardSkeleton .skeleton-sub-item {
            height: 47px;
            border-radius: 8px;
            padding: 8px 12px;
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
            gap: 3px;
            justify-content: center;
        }
        @media (max-width: 1024px) {
            #dashboardSkeleton .skeleton-stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
            #dashboardSkeleton .skeleton-sub-card { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
        }
        @media (max-width: 768px) {
            /* Real: stats margin-top:40, padding:0 12, 1 ustun */
            #dashboardSkeleton.dashboard-skeleton-wrap { padding: 40px 12px 16px !important; }
            #dashboardSkeleton .skeleton-stats-grid { grid-template-columns: minmax(0, 1fr) !important; gap: 16px !important; }
            #dashboardSkeleton .skeleton-card { height: 85px; padding: 14px 16px !important; }
            #dashboardSkeleton .skeleton-circle { width: 38px; height: 38px; }
            #dashboardSkeleton .skeleton-chart { height: 312px !important; padding: 16px; }
            #dashboardSkeleton .skeleton-sub-card { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; padding: 10px 12px; gap: 8px !important; }
            #dashboardSkeleton .skeleton-sub-item { height: 43px; padding: 6px 10px; }
        }
        @media (max-width: 480px) {
            /* Real: stats margin-top:20; chart padding:0 10 (boshqalar 12) */
            #dashboardSkeleton.dashboard-skeleton-wrap { padding: 20px 12px 16px !important; }
            #dashboardSkeleton .skeleton-card { height: 77px; padding: 12px 14px !important; }
            #dashboardSkeleton .skeleton-circle { width: 34px; height: 34px; }
            #dashboardSkeleton .skeleton-chart { height: 258px !important; padding: 12px; margin-left: -2px; margin-right: -2px; }
            #dashboardSkeleton .skeleton-donut { width: 110px !important; height: 110px !important; border-width: 14px; }
            #dashboardSkeleton .skeleton-sub-card { padding: 8px 10px; gap: 6px !important; }
            #dashboardSkeleton .skeleton-sub-item { height: 41px; padding: 5px 8px; }
        }
    `;
    document.head.appendChild(style);
}

function showDashboardSkeleton() {
    injectSkeletonStyles();

    const mainContent = document.querySelector('.main-content');
    if (!mainContent) return;

    const statsGrid = document.querySelector('.stats-grid');
    const chartWrapper = document.querySelector('.chart-wrapper');
    const subscriptionWrapper = document.querySelector('.subscription-wrapper');

    if (statsGrid) statsGrid.style.display = 'none';
    if (chartWrapper) chartWrapper.style.display = 'none';
    if (subscriptionWrapper) subscriptionWrapper.style.display = 'none';

    if (document.getElementById('dashboardSkeleton')) return;

    const skeleton = document.createElement('div');
    skeleton.id = 'dashboardSkeleton';
    skeleton.className = 'dashboard-skeleton-wrap';

    // 6 karta: birinchi 3 tasida stat-change yo'q, oxirgi 3 tasida bor
    let cardsHtml = '';
    for (let i = 0; i < 6; i++) {
        cardsHtml += `
            <div class="skeleton-card">
                <div class="skeleton-box skeleton-circle"></div>
                <div style="flex:1; min-width:0;">
                    <div class="skeleton-box skeleton-line" style="width: 45%; height: 11px; margin-bottom: 6px;"></div>
                    <div class="skeleton-box skeleton-line" style="width: 65%; height: 26px; margin-bottom: 0;"></div>
                    ${i >= 3 ? '<div class="skeleton-box skeleton-line" style="width: 38%; height: 11px; margin: 6px 0 0;"></div>' : ''}
                </div>
            </div>
        `;
    }

    let subHtml = '';
    for (let i = 0; i < 4; i++) {
        subHtml += `
            <div class="skeleton-sub-item" style="background: var(--g-soft-bg, var(--bg-hover)); border: 1px solid var(--border-color);">
                <div class="skeleton-box skeleton-line" style="width: 55%; height: 9px; margin-bottom: 0;"></div>
                <div class="skeleton-box skeleton-line" style="width: 75%; height: 14px; margin-bottom: 0;"></div>
            </div>
        `;
    }

    skeleton.innerHTML = `
        <div class="skeleton-stats-grid">
            ${cardsHtml}
        </div>
        <div class="skeleton-chart">
            <div class="skeleton-chart-head">
                <div class="skeleton-box skeleton-line" style="width: 190px; max-width: 60%; height: 16px; margin-bottom: 0;"></div>
                <div style="display:flex; gap:12px;">
                    <div class="skeleton-box skeleton-line" style="width: 72px; height: 12px; margin-bottom: 0;"></div>
                    <div class="skeleton-box skeleton-line" style="width: 92px; height: 12px; margin-bottom: 0;"></div>
                    <div class="skeleton-box skeleton-line" style="width: 82px; height: 12px; margin-bottom: 0;"></div>
                </div>
            </div>
            <div class="skeleton-chart-body">
                <div class="skeleton-box skeleton-donut"></div>
            </div>
        </div>
        <div class="skeleton-sub-card">
            ${subHtml}
        </div>
    `;

    if (statsGrid && statsGrid.parentNode === mainContent) {
        mainContent.insertBefore(skeleton, statsGrid);
    } else if (chartWrapper && chartWrapper.parentNode === mainContent) {
        mainContent.insertBefore(skeleton, chartWrapper);
    } else {
        mainContent.appendChild(skeleton);
    }
}

function hideDashboardSkeleton() {
    const skeleton = document.getElementById('dashboardSkeleton');
    if (skeleton) skeleton.remove();

    const statsGrid = document.querySelector('.stats-grid');
    const chartWrapper = document.querySelector('.chart-wrapper');
    const subscriptionWrapper = document.querySelector('.subscription-wrapper');

    if (statsGrid) statsGrid.style.display = '';
    if (chartWrapper) chartWrapper.style.display = '';
    if (subscriptionWrapper) subscriptionWrapper.style.display = '';
}

// ============================================================
// GLASSMORPHISM TOAST
// ============================================================
function showGlassToast(message, type = 'success') {
    const existing = document.querySelector('.glass-toast');
    if (existing) existing.remove();

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const isError = type === 'error';
    const isWarning = type === 'warning';

    const iconClass = isError
        ? 'fa-exclamation-circle'
        : (isWarning ? 'fa-exclamation-triangle' : 'fa-check-circle');
    const iconColor = isError
        ? '#ff3b30'
        : (isWarning ? '#ff9500' : '#34c759');

    const toast = document.createElement('div');
    toast.className = 'glass-toast';
    toast.style.cssText = `
        position: fixed; top: 85px; left: 50%; transform: translateX(-50%) translateY(-20px);
        z-index: 100000;
        padding: 12px 24px;
        background: ${isDark ? 'rgba(30, 30, 35, 0.72)' : 'rgba(255, 255, 255, 0.78)'};
        backdrop-filter: blur(16px) saturate(180%);
        -webkit-backdrop-filter: blur(16px) saturate(180%);
        border: 1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)'};
        border-radius: 30px;
        box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.18);
        color: var(--text-primary);
        font-family: 'Inter', sans-serif;
        font-size: 0.9rem; font-weight: 600;
        display: flex; align-items: center; gap: 10px;
        max-width: calc(100vw - 32px);
        opacity: 0;
        transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    `;

    const icon = document.createElement('i');
    icon.className = `fas ${iconClass}`;
    icon.style.cssText = `color: ${iconColor}; font-size: 1.2rem; flex-shrink: 0;`;

    const textSpan = document.createElement('span');
    textSpan.textContent = String(message || '');

    toast.appendChild(icon);
    toast.appendChild(textSpan);
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(-50%) translateY(0)';
    }, 50);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(-20px)';
        setTimeout(() => toast.remove(), 400);
    }, isError ? 4000 : 3000);
}

// ============================================================
// SAHIFA YUKLANGANDA
// ============================================================
document.addEventListener('DOMContentLoaded', function () {
    if (dashboardLoaded) return;
    dashboardLoaded = true;

    console.log('🚀 Dashboard yuklanmoqda (v3.2)...');

    const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    if (!token) {
        window.location.replace('index.html');
        return;
    }

    const user = Auth.getUser();
    if (user) {
        const nameEl = document.getElementById('userName');
        const initialEl = document.getElementById('userInitial');
        const schoolEl = document.getElementById('schoolName');
        if (nameEl) nameEl.textContent = Auth.getUserName();
        if (initialEl) initialEl.textContent = Auth.getUserInitial();
        if (schoolEl) schoolEl.textContent = user.schoolName || "Nurli Ta'lim Markazi";
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        const newBtn = logoutBtn.cloneNode(true);
        logoutBtn.parentNode.replaceChild(newBtn, logoutBtn);
        newBtn.addEventListener('click', async function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (await appConfirm('Haqiqatan ham chiqmoqchimisiz?')) {
                Auth.logout();
            }
        });
    }

    const initAudioOnce = function () {
        initAudio();
        document.removeEventListener('click', initAudioOnce);
        document.removeEventListener('touchstart', initAudioOnce);
        document.removeEventListener('keydown', initAudioOnce);
    };
    document.addEventListener('click', initAudioOnce);
    document.addEventListener('touchstart', initAudioOnce);
    document.addEventListener('keydown', initAudioOnce);

    // Theme almashganda chart legend rangini yangilash
    themeObserver = new MutationObserver(function (mutations) {
        for (const m of mutations) {
            if (m.attributeName === 'data-theme' && dashboardChart) {
                const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
                if (dashboardChart.options?.plugins?.legend?.labels) {
                    dashboardChart.options.plugins.legend.labels.color = isDark ? '#ffffff' : '#1c1c1e';
                }
                // Pie bo'laklari orasidagi chiziq ham tema bilan almashadi
                const ds = dashboardChart.data?.datasets?.[0];
                if (ds) ds.borderColor = isDark ? '#1c1c1e' : '#ffffff';
                dashboardChart.update('none');
            }
        }
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    updateNotificationBadge();

    // Dastlabki yuklanish
    loadDashboardStats(true);

    refreshInterval = setInterval(function () {
        if (!document.hidden && !isStatsLoading) {
            loadDashboardStats(false);
        }
    }, 30000);

    notificationCheckInterval = setInterval(function () {
        if (!document.hidden) {
            updateNotificationBadge();
        }
    }, 8000);

    profileCheckInterval = setInterval(function () {
        if (!document.hidden) {
            Auth.checkAuth();
        }
    }, 60000);

    subscriptionUpdateInterval = setInterval(updateSubscriptionCountdown, 1000);

    document.addEventListener('visibilitychange', function () {
        if (!document.hidden && !isStatsLoading) {
            const now = Date.now();
            if (!cachedStats || (now - statsCacheTime) >= CACHE_DURATION) {
                loadDashboardStats(false);
            }
        }
    });

    console.log('✅ Dashboard yuklandi!');
});

// ============================================================
// SUBSCRIPTION COUNTDOWN
// ============================================================
function updateSubscriptionCountdown() {
    const subEndDateEl = document.getElementById('subEndDate');
    const subDaysLeftEl = document.getElementById('subDaysLeft');
    const subStatusEl = document.getElementById('subStatus');
    const subTypeEl = document.getElementById('subType');

    if (typeof window.statsData === 'undefined' || !window.statsData || !window.statsData.subscription) {
        return;
    }

    const sub = window.statsData.subscription;
    const endDateRaw = sub.endDate || sub.enddate;
    const endDate = endDateRaw ? new Date(endDateRaw) : null;
    const now = new Date();

    // Obuna tugashiga <=7 kun qolsa yoki tugagan bo'lsa — ogohlantirish banneri
    const warnEl = document.getElementById('subExpiryWarning');
    if (warnEl && endDate && !isNaN(endDate.getTime())) {
        const msLeft = endDate - now;
        const daysLeft = Math.floor(msLeft / (1000 * 60 * 60 * 24));
        const hoursLeft = Math.floor((msLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        let warnHtml = '';
        let warnStyle = '';
        if (msLeft <= 0 || sub.status === 'expired' || sub.status === 'inactive') {
            warnHtml = '⚠️ Obuna muddati tugagan! Xizmat uzilmasligi uchun obunani yangilang. <a href="settings.html" style="color:inherit;text-decoration:underline;">Sozlamalar</a>';
            warnStyle = 'background:rgba(255,59,48,0.15);color:#ff3b30;border:1px solid rgba(255,59,48,0.45);';
        } else if (daysLeft <= 7) {
            warnHtml = `⚠️ Obuna tugashiga ${daysLeft} kun ${hoursLeft} soat qoldi! Uzilish bo'lmasligi uchun oldindan yangilab qo'ying. <a href="settings.html" style="color:inherit;text-decoration:underline;">Sozlamalar</a>`;
            warnStyle = 'background:rgba(255,149,0,0.15);color:#ff9500;border:1px solid rgba(255,149,0,0.45);';
        }
        if (warnEl.dataset.warn !== warnHtml) {
            warnEl.dataset.warn = warnHtml;
            warnEl.innerHTML = warnHtml;
            warnEl.style.cssText = warnHtml
                ? 'display:block;margin-bottom:12px;padding:14px 18px;border-radius:14px;font-weight:700;font-size:0.95rem;' + warnStyle
                : 'display:none;';
        }
    }

    if (subStatusEl) {
        if (sub.status === 'active' && endDate && endDate > now) {
            subStatusEl.className = 'value status-active';
            subStatusEl.innerHTML = `
                <svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                    <polyline points="20 6 9 17 4 12"/>
                </svg>
                Faol
            `;
        } else if (sub.status === 'active' && endDate && endDate <= now) {
            subStatusEl.className = 'value status-expired';
            subStatusEl.innerHTML = `
                <svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                Muddati tugagan
            `;
        } else {
            subStatusEl.className = 'value status-inactive';
            subStatusEl.innerHTML = `
                <svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="15" y1="9" x2="9" y2="15"/>
                    <line x1="9" y1="9" x2="15" y2="15"/>
                </svg>
                Faol emas
            `;
        }
    }

    if (subTypeEl) {
        const typeMap = {
            'monthly': 'Oylik',
            '6months': '6 oylik',
            'yearly': 'Yillik',
            'custom': 'Custom',
            'none': "Yo'q"
        };
        const typeLabel = typeMap[sub.type] || sub.type || "Yo'q";
        subTypeEl.innerHTML = `
            <svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                <path d="M2 17l10 5 10-5"/>
                <path d="M2 12l10 5 10-5"/>
            </svg>
            ${typeLabel}
        `;
    }

    if (subEndDateEl && endDate && !isNaN(endDate.getTime())) {
        const options = {
            timeZone: 'Asia/Tashkent',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        };
        const formatted = endDate.toLocaleString('uz-UZ', options).replace(/\//g, '-');
        const parts = formatted.split(', ');
        const datePart = parts[0] || '';
        const timePart = parts[1] || '';

        subEndDateEl.innerHTML = `
            <svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
            </svg>
            ${datePart} <span class="time-part">${timePart}</span>
        `;
    } else if (subEndDateEl) {
        subEndDateEl.innerHTML = `
            <svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
            </svg>
            -
        `;
    }

    if (subDaysLeftEl && endDate && !isNaN(endDate.getTime())) {
        const diff = endDate - now;
        if (diff > 0) {
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            subDaysLeftEl.innerHTML = `
                <svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                </svg>
                ${days} <span class="countdown">kun ${hours} soat ${minutes} daqiqa ${seconds} soniya</span>
            `;
        } else {
            subDaysLeftEl.innerHTML = `
                <svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                0 <span class="countdown">kun</span>
            `;
        }
    } else if (subDaysLeftEl) {
        subDaysLeftEl.innerHTML = `
            <svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
            </svg>
            0 <span class="countdown">kun</span>
        `;
    }
}

// ============================================================
// XABAR BADGE
// ============================================================
async function updateNotificationBadge() {
    if (isNotificationsLoading) return;
    isNotificationsLoading = true;

    try {
        const token = Auth.getToken();
        if (!token) return;

        const controller = new AbortController();
        const timeoutId = setTimeout(function () {
            controller.abort();
        }, 12000);

        try {
            const response = await fetch(API.baseURL + '/api/notifications', {
                headers: API.getHeaders(),
                signal: controller.signal,
                cache: 'no-cache'
            });
            clearTimeout(timeoutId);

            if (!response.ok) return;

            const data = await response.json();
            if (!data.success || !data.data) return;

            const user = Auth.getUser();
            const userId = user?.id || user?._id || null;

            const myNotifications = data.data.filter(function (n) {
                if (!n.recipientId) {
                    return n.recipientRole === 'all' || n.recipientRole === 'admin_customer';
                }
                if (!userId) return true;
                return String(n.recipientId) === String(userId);
            });

            const unreadCount = myNotifications.filter(function (n) {
                return !n.isRead;
            }).length;

            const badge = document.getElementById('notificationBadge');
            if (badge) {
                if (unreadCount > 0) {
                    badge.style.display = 'block';
                    badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
                    badge.style.animation = 'none';
                    setTimeout(function () {
                        badge.style.animation = 'badgePulse 0.5s ease';
                    }, 10);
                } else {
                    badge.style.display = 'none';
                }
            }

            const sidebarBadge = document.getElementById('sidebarBadge');
            if (sidebarBadge) {
                if (unreadCount > 0) {
                    sidebarBadge.style.display = 'inline';
                    sidebarBadge.textContent = unreadCount > 99 ? '99+' : unreadCount;
                } else {
                    sidebarBadge.style.display = 'none';
                }
            }

            if (unreadCount > lastUnreadCount) {
                const diff = unreadCount - lastUnreadCount;
                playNotificationSound();
                setTimeout(function () {
                    playNotificationSound();
                }, 300);
                showNotificationToast(diff + ' ta yangi xabar keldi!');
            }

            lastUnreadCount = unreadCount;
            notificationRetryCount = 0;

        } catch (fetchError) {
            clearTimeout(timeoutId);
            if (fetchError.name === 'AbortError') {
                if (notificationRetryCount < maxNotificationRetry) {
                    notificationRetryCount++;
                    setTimeout(function () {
                        updateNotificationBadge();
                    }, 2500);
                }
            }
        }
    } catch (error) {
        console.error('Badge xatosi:', error);
    } finally {
        isNotificationsLoading = false;
    }
}

// ============================================================
// TOAST XABAR (Eski xabarlar uchun)
// ============================================================
function showNotificationToast(message) {
    const existing = document.querySelector('.notification-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'notification-toast';
    toast.innerHTML =
        '<i class="fas fa-bell" style="font-size:1.2rem;"></i>' +
        '<span></span>' +
        '<button type="button" onclick="this.parentElement.remove()">×</button>';
    const span = toast.querySelector('span');
    if (span) span.textContent = String(message || '').replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F\s]+/u, '');

    toast.addEventListener('click', function (e) {
        if (e.target.tagName !== 'BUTTON') {
            window.location.href = 'notifications.html';
        }
    });

    document.body.appendChild(toast);

    setTimeout(function () {
        if (toast.parentElement) {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.5s';
            setTimeout(function () {
                if (toast.parentElement) toast.remove();
            }, 500);
        }
    }, 5000);
}

// ============================================================
// DASHBOARD STATISTIKASI + CHART (RETRY + COLD START BILAN)
// ============================================================
async function loadDashboardStats(isInitialLoad = false, retryAttempt = 0) {
    if (retryAttempt === 0 && isStatsLoading && !isInitialLoad) {
        return;
    }

    const now = Date.now();
    if (retryAttempt === 0 && cachedStats && (now - statsCacheTime) < CACHE_DURATION) {
        console.log('📊 Cache dan statistika yuklandi');
        renderStats(cachedStats);
        if (isInitialLoad) {
            hideDashboardSkeleton();
        }
        return;
    }

    isStatsLoading = true;

    if (isInitialLoad && retryAttempt === 0) {
        showDashboardSkeleton();
    }

    const timeoutMs = isInitialLoad ? 25000 : 15000;
    const controller = new AbortController();
    const timeoutId = setTimeout(function () {
        controller.abort();
    }, timeoutMs);

    try {
        console.log(`📊 Serverdan statistika yuklanmoqda... (urinish: ${retryAttempt + 1})`);

        const response = await fetch(API.baseURL + '/api/dashboard/stats', {
            headers: API.getHeaders(),
            signal: controller.signal,
            cache: 'no-cache'
        });
        clearTimeout(timeoutId);

        if (response.status === 401) {
            isStatsLoading = false;
            if (isInitialLoad) hideDashboardSkeleton();
            Auth.logout();
            return;
        }

        if (response.status === 403) {
            isStatsLoading = false;
            if (isInitialLoad) hideDashboardSkeleton();
            let errMsg = "Ruxsat yo'q yoki obuna faol emas";
            try {
                const errData = await response.json();
                if (errData?.message) errMsg = errData.message;
            } catch (e) {}
            showGlassToast(errMsg, 'error');
            return;
        }

        // Render uyg'onayotganda 502/503/504 bo'lsa — retry qilamiz
        if (!response.ok) {
            const isTransient = response.status >= 500 || response.status === 429;
            if (isTransient && isInitialLoad && retryAttempt < 3) {
                const delay = (retryAttempt + 1) * 1500;
                console.warn(`⏳ Server ${response.status} qaytardi, ${delay}ms dan keyin qayta uriniladi...`);
                initialLoadRetryTimer = setTimeout(function () {
                    loadDashboardStats(true, retryAttempt + 1);
                }, delay);
                return;
            }
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        if (!data || !data.success || !data.data) {
            if (isInitialLoad && retryAttempt < 2) {
                const delay = (retryAttempt + 1) * 1500;
                initialLoadRetryTimer = setTimeout(function () {
                    loadDashboardStats(true, retryAttempt + 1);
                }, delay);
                return;
            }
            throw new Error(data?.message || 'Noto\'g\'ri server javobi');
        }

        const stats = data.data;
        cachedStats = stats;
        statsCacheTime = Date.now();
        window.statsData = stats;

        renderStats(stats);
        isStatsLoading = false;

        if (isInitialLoad) {
            hideDashboardSkeleton();
            showGlassToast('Dashboard ma\'lumotlari yuklandi', 'success');
        }

    } catch (error) {
        clearTimeout(timeoutId);

        const maxRetries = isInitialLoad ? 3 : 0;
        if (retryAttempt < maxRetries) {
            const delay = retryAttempt === 0 ? 1500 : (retryAttempt === 1 ? 2500 : 3500);
            console.warn(`⏳ Statistika sekinlashdi (${error.name || error.message}), ${delay}ms dan keyin qayta uriniladi...`);
            initialLoadRetryTimer = setTimeout(function () {
                loadDashboardStats(isInitialLoad, retryAttempt + 1);
            }, delay);
            return;
        }

        isStatsLoading = false;

        if (error.name !== 'AbortError') {
            console.error('❌ Statistika xatosi:', error);
        } else {
            console.warn('⏱️ Statistika so\'rovi vaqti tugadi');
        }

        if (cachedStats) {
            console.log('📊 Xatolikda cache dan ko\'rsatilmoqda');
            renderStats(cachedStats);
        }

        if (isInitialLoad) {
            hideDashboardSkeleton();
            if (!cachedStats) {
                showGlassToast('Dashboardni yuklashda xatolik yuz berdi', 'error');
            }
        }
    }
}

// ============================================================
// STATISTIKANI RENDER QILISH
// ============================================================
function renderStats(stats) {
    if (!stats || typeof stats !== 'object') return;

    const totalStaffEl = document.getElementById('totalStaff');
    if (totalStaffEl) totalStaffEl.textContent = stats.staffCount || 0;

    const teacherCountEl = document.getElementById('teacherCount');
    if (teacherCountEl) teacherCountEl.textContent = stats.teacherCount || 0;

    const studentCountEl = document.getElementById('studentCount');
    if (studentCountEl) studentCountEl.textContent = stats.studentCount || 0;

    const totalPresent = stats.attendanceStats?.present || 0;
    const presentEl = document.getElementById('presentCount');
    if (presentEl) presentEl.textContent = totalPresent;

    const totalAbsent = stats.attendanceStats?.absent || 0;
    const absentEl = document.getElementById('absentCount');
    if (absentEl) absentEl.textContent = totalAbsent;

    const totalAbsentReason = stats.attendanceStats?.absent_reason || 0;
    const absentReasonEl = document.getElementById('absentReasonCount');
    if (absentReasonEl) absentReasonEl.textContent = totalAbsentReason;

    updateSubscriptionCountdown();

    // Chart xavfsiz yaratish (chart xatosi statsni yiqitmasin)
    try {
        createDashboardChart(stats);
    } catch (chartErr) {
        console.warn('⚠️ Chart yaratishda xatolik:', chartErr);
    }
}

// ============================================================
// PIE CHART - BO'SH HOLAT BILAN
// ============================================================
function createDashboardChart(stats) {
    const ctx = document.getElementById('dashboardChart');
    if (!ctx || typeof Chart === 'undefined') return;

    const chartContainer = ctx.parentElement;
    if (!chartContainer) return;

    const staffCount = Number(stats.staffCount) || 0;
    const teacherCount = Number(stats.teacherCount) || 0;
    const studentCount = Number(stats.studentCount) || 0;
    const totalEntities = staffCount + teacherCount + studentCount;

    const existingChart = typeof Chart.getChart === 'function' ? Chart.getChart(ctx) : null;
    if (existingChart && existingChart !== dashboardChart) {
        existingChart.destroy();
    }

    if (totalEntities === 0) {
        if (dashboardChart) {
            dashboardChart.destroy();
            dashboardChart = null;
        }

        ctx.style.display = 'none';

        let emptyDiv = chartContainer.querySelector('.chart-empty-state');
        if (!emptyDiv) {
            emptyDiv = document.createElement('div');
            emptyDiv.className = 'chart-empty-state';
            emptyDiv.style.cssText = `
                height: 100%; display: flex; flex-direction: column;
                align-items: center; justify-content: center;
                color: var(--text-muted); text-align: center;
                animation: fadeInEmpty 0.5s ease;
            `;
            emptyDiv.innerHTML = `
                <div style="width: 70px; height: 70px; border-radius: 50%; background: var(--bg-hover); display: flex; align-items: center; justify-content: center; margin-bottom: 16px;">
                    <i class="fas fa-chart-pie" style="font-size: 2rem; opacity: 0.4;"></i>
                </div>
                <h4 style="color: var(--text-primary); font-size: 1rem; font-weight: 700; margin-bottom: 8px;">Hali hech qanday ma'lumot qo'shilmagan</h4>
                <p style="font-size: 0.85rem; max-width: 320px; line-height: 1.6; margin: 0 auto;">
                    Statistikani ko'rish uchun iltimos, <b>Xodimlar</b>, <b>O'qituvchilar</b> yoki <b>O'quvchilar</b> bo'limiga o'tib ma'lumot qo'shing.
                </p>
            `;

            if (!document.getElementById('emptyStateStyle')) {
                const style = document.createElement('style');
                style.id = 'emptyStateStyle';
                style.textContent = `
                    @keyframes fadeInEmpty { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                `;
                document.head.appendChild(style);
            }

            chartContainer.appendChild(emptyDiv);
        }
        return;
    }

    ctx.style.display = 'block';
    const emptyDiv = chartContainer.querySelector('.chart-empty-state');
    if (emptyDiv) emptyDiv.remove();

    if (dashboardChart) {
        dashboardChart.destroy();
        dashboardChart = null;
    }

    const labels = ['Xodimlar', "O'qituvchilar", "O'quvchilar"];
    const dataValues = [staffCount, teacherCount, studentCount];
    const colors = ['#007aff', '#34c759', '#ff9500'];
    const backgroundColors = [
        'rgba(0, 122, 255, 0.85)',
        'rgba(52, 199, 89, 0.85)',
        'rgba(255, 149, 0, 0.85)'
    ];

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#ffffff' : '#1c1c1e';

    dashboardChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: dataValues,
                backgroundColor: backgroundColors,
                borderColor: isDark ? '#1c1c1e' : '#ffffff',
                borderWidth: 2,
                hoverOffset: 6,
                hoverBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            radius: '92%',
            layout: { padding: { top: 4, bottom: 2 } },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        usePointStyle: true,
                        pointStyle: 'circle',
                        padding: window.innerWidth <= 768 ? 14 : 20,
                        boxWidth: 10,
                        boxHeight: 10,
                        font: {
                            size: window.innerWidth <= 480 ? 12 : 13,
                            family: 'Inter',
                            weight: '600'
                        },
                        color: textColor
                    }
                }
            },
            animation: {
                animateRotate: true,
                duration: 1000,
                easing: 'easeInOutQuart'
            }
        }
    });
}

// ============================================================
// CLEANUP
// ============================================================
window.addEventListener('beforeunload', function () {
    if (refreshInterval) clearInterval(refreshInterval);
    if (notificationCheckInterval) clearInterval(notificationCheckInterval);
    if (profileCheckInterval) clearInterval(profileCheckInterval);
    if (subscriptionUpdateInterval) clearInterval(subscriptionUpdateInterval);
    if (initialLoadRetryTimer) clearTimeout(initialLoadRetryTimer);
    if (themeObserver) {
        themeObserver.disconnect();
        themeObserver = null;
    }
    if (dashboardChart) {
        dashboardChart.destroy();
        dashboardChart = null;
    }
    cachedStats = null;
});

console.log('✅ dashboard.js yuklandi (v3.2 — Tezkor + Retry + Skeleton)');
