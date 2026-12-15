// ============================================================
// ATTENDANCE - DAVOMAT (v9.8 - Skeleton Loading)
// ⭐ Guruhga davomat qilingan bo'lsa, tugma "Tahrirlash" ga o'zgaradi
// ⭐ Ikkita yuklanish (Double Spinner) muammosi to'liq tuzatildi
// ⭐ Xatoliklarni ushlash (Error handling) yaxshilandi
// ⭐ YANGI: Skeleton Loading (dashboard/staff kabi)
// ⭐ YANGI: Glassmorphism xabar (Yuklandi)
// ============================================================

let allGroups = [];
let allAttendances = [];
let currentDate = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; })();

// ⭐ TAB STATE
let activeTab = 'staff';

// ⭐ Guruhlar yuklandi flag
window._groupsLoaded = false;

// ============================================================
// YORDAMCHI FUNKSIYALAR
// ============================================================
function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getAttendanceUniqueKey(att) {
    if (!att.date) return null;
    if (att.studentId) return `student_${String(att.studentId)}_${att.groupId ? String(att.groupId) : 'nogroup'}_${att.date}`;
    if (att.teacherId) return `teacher_${String(att.teacherId)}_${att.date}`;
    if (att.staffId) return `staff_${String(att.staffId)}_${att.date}`;
    return null;
}

function deduplicateAttendances(attendances) {
    const seen = new Map();
    const result = [];

    attendances.forEach(att => {
        const key = getAttendanceUniqueKey(att);
        if (!key) return;

        if (!seen.has(key)) {
            seen.set(key, att);
            result.push(att);
        } else {
            const existing = seen.get(key);
            const existingTime = new Date(existing.updatedAt || existing.createdAt || 0).getTime();
            const currentTime = new Date(att.updatedAt || att.createdAt || 0).getTime();
            
            if (currentTime > existingTime) {
                seen.set(key, att);
                const idx = result.findIndex(r => getAttendanceUniqueKey(r) === key);
                if (idx >= 0) result[idx] = att;
            }
        }
    });

    return result;
}

// ============================================================
// ⭐ YANGI: SKELETON LOADING
// ============================================================
function injectAttendanceSkeletonStyles() {
    if (document.getElementById('attendanceSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'attendanceSkeletonStyles';
    // O'lchamlar attendance.css / attendance-tabs.css / teacher-staff
    // renderidan: toolbar padding:18 22 (sana 37), main-tab 46,
    // ichki ts-tab 41, stat karta 76, jadval sarlavha 45 / qator 70,
    // guruh karta padding:18, statistika 41, tugmalar 43.
    style.textContent = `
        #attendanceSkeleton { padding: 0 !important; }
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
            animation: shimmerAttendance 1.5s infinite;
        }
        [data-theme="light"] .skeleton-box::after {
            background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent);
        }
        @keyframes shimmerAttendance {
            100% { transform: translateX(100%); }
        }
        .skeleton-line {
            height: 12px;
            border-radius: 6px;
        }
        #attendanceSkeleton .skeleton-att-toolbar {
            display: flex; gap: 12px; margin-bottom: 16px; padding: 18px 22px;
            background: var(--bg-card); border: 1px solid var(--border-color);
            border-radius: 12px; align-items: center; flex-wrap: wrap;
            box-sizing: border-box;
        }
        #attendanceSkeleton .skeleton-att-group {
            display: flex; align-items: center; gap: 8px;
        }
        #attendanceSkeleton .skeleton-staff-bot {
            padding: 18px 22px; margin-bottom: 16px; box-sizing: border-box;
            background: var(--bg-card); border: 1px solid var(--border-color);
            border-radius: 12px;
        }
        #attendanceSkeleton .skeleton-staff-bot-grid {
            display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px 16px; margin-top: 14px;
        }
        #attendanceSkeleton .skeleton-main-tabs {
            display: flex; gap: 8px; margin-bottom: 16px; padding: 6px;
            background: var(--bg-card); border: 1px solid var(--border-color);
            border-radius: 12px; box-sizing: border-box;
        }
        #attendanceSkeleton .skeleton-tab {
            flex: 1; height: 46px; border-radius: 8px;
        }
        #attendanceSkeleton .skeleton-ts-tabs {
            display: flex; gap: 8px; margin-bottom: 20px; padding: 6px;
            background: var(--bg-hover); border: 1px solid var(--border-color);
            border-radius: 12px; box-sizing: border-box;
        }
        #attendanceSkeleton .skeleton-ts-tab {
            flex: 1; height: 41px; border-radius: 8px;
        }
        #attendanceSkeleton .skeleton-stats-grid-att {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
            gap: 10px; margin-bottom: 20px;
        }
        #attendanceSkeleton .skeleton-stat-card {
            height: 76px;
            padding: 15px !important;
            border-radius: 12px;
            border: 1px solid var(--border-color);
            background: var(--bg-card);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 4px;
            box-sizing: border-box;
        }
        #attendanceSkeleton .skeleton-table-scroll { overflow-x: auto; }
        #attendanceSkeleton .skeleton-table-inner { min-width: 500px; }
        #attendanceSkeleton .skeleton-table-head-att {
            display: flex; gap: 16px; align-items: center;
            height: 45px; padding: 0 15px; box-sizing: border-box;
            background: var(--bg-hover); border-bottom: 1px solid var(--border-color);
        }
        #attendanceSkeleton .skeleton-table-row {
            display: flex;
            gap: 16px;
            align-items: center;
            height: 70px;
            padding: 0 15px !important;
            border-bottom: 1px solid var(--border-color);
            box-sizing: border-box;
        }
        #attendanceSkeleton .skeleton-table-row:last-child {
            border-bottom: none;
        }
        #attendanceSkeleton .skeleton-sub-toolbar {
            display: flex; gap: 12px; margin-bottom: 16px; padding: 14px 18px;
            background: var(--bg-card); border: 1px solid var(--border-color);
            border-radius: 12px; align-items: center; flex-wrap: wrap;
            box-sizing: border-box;
        }
        #attendanceSkeleton .skeleton-groups-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr));
            gap: 16px;
            padding: 0 4px;
        }
        #attendanceSkeleton .skeleton-group-card {
            border: 1px solid var(--border-color);
            border-radius: 14px;
            padding: 18px;
            background: var(--bg-card);
            display: flex;
            flex-direction: column;
            gap: 14px;
            box-sizing: border-box;
        }
        @keyframes fadeInAttendanceSkeleton {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        @media (max-width: 768px) {
            #attendanceSkeleton .skeleton-att-toolbar {
                padding: 12px 14px; flex-direction: column;
                align-items: stretch; gap: 10px;
            }
            #attendanceSkeleton .skeleton-att-group {
                flex-direction: column; align-items: stretch;
            }
            #attendanceSkeleton .skeleton-att-date { width: 100% !important; }
            #attendanceSkeleton .skeleton-att-refresh {
                width: 100% !important; margin-left: 0 !important;
            }
            #attendanceSkeleton .skeleton-staff-bot { padding: 14px; }
            #attendanceSkeleton .skeleton-staff-bot-grid { grid-template-columns: minmax(0, 1fr); }
            #attendanceSkeleton .skeleton-main-tabs { padding: 5px; gap: 6px; }
            #attendanceSkeleton .skeleton-tab { height: 40px; }
            #attendanceSkeleton .skeleton-sub-toolbar {
                padding: 12px 14px; flex-direction: column;
                align-items: stretch; gap: 10px;
            }
            #attendanceSkeleton .skeleton-sub-group {
                flex-direction: column; align-items: stretch !important;
            }
            #attendanceSkeleton .skeleton-sub-btn { width: 100% !important; }
            #attendanceSkeleton .skeleton-groups-grid {
                grid-template-columns: minmax(0, 1fr); gap: 12px;
            }
        }
        @media (max-width: 480px) {
            #attendanceSkeleton .skeleton-tab { height: 36px; }
            #attendanceSkeleton .skeleton-group-card { padding: 12px; }
            #attendanceSkeleton .skeleton-group-avatar {
                width: 38px !important; height: 38px !important;
            }
        }
    `;
    document.head.appendChild(style);
}

function showAttendanceSkeleton(tabType = 'staff') {
    injectAttendanceSkeletonStyles();

    const toolbar = document.querySelector('.att-toolbar');
    const mainTabs = document.querySelector('.main-tabs');
    const tabStaff = document.getElementById('tab-content-staff');
    const tabGroups = document.getElementById('tab-content-groups');
    ['staffBotCard', 'teacherBotCard'].forEach(id => {
        const c = document.getElementById(id);
        if (c) c.style.display = 'none';
    });
    if (toolbar) toolbar.style.display = 'none';
    if (mainTabs) mainTabs.style.display = 'none';
    if (tabStaff) tabStaff.style.display = 'none';
    if (tabGroups) tabGroups.style.display = 'none';

    if (document.getElementById('attendanceSkeleton')) return;

    const container = document.querySelector('.attendance-container');
    if (!container) return;

    const skeleton = document.createElement('div');
    skeleton.id = 'attendanceSkeleton';
    skeleton.style.cssText = 'width: 100%; animation: fadeInAttendanceSkeleton 0.3s ease;';

    const toolbarHtml = `
        <div class="skeleton-att-toolbar">
            <div class="skeleton-att-group">
                <div class="skeleton-box skeleton-line" style="width: 64px;"></div>
                <div class="skeleton-box skeleton-att-date" style="width: 160px; height: 37px; border-radius: 8px;"></div>
            </div>
            <div class="skeleton-box skeleton-att-refresh" style="width: 118px; height: 36px; border-radius: 8px; margin-left: auto;"></div>
        </div>
    `;

    const tabsHtml = `
        <div class="skeleton-main-tabs">
            <div class="skeleton-box skeleton-tab"></div>
            <div class="skeleton-box skeleton-tab"></div>
        </div>
    `;

    let contentHtml = '';

    if (tabType === 'staff') {
        // Real staff tab: ichki tablar + 5 statistika + jadval + Telegram
        // tugmasi. Bot sozlamalari paneli real sahifada yo'q.
        const innerTabsHtml = `
            <div class="skeleton-ts-tabs">
                <div class="skeleton-box skeleton-ts-tab" style="background: var(--bg-card);"></div>
                <div class="skeleton-box skeleton-ts-tab" style="background: var(--bg-card);"></div>
            </div>
        `;

        let statsHtml = '<div class="skeleton-stats-grid-att">';
        for (let i = 0; i < 5; i++) {
            statsHtml += `
                <div class="skeleton-stat-card">
                    <div class="skeleton-box skeleton-line" style="width: 40%; height: 24px;"></div>
                    <div class="skeleton-box skeleton-line" style="width: 60%; height: 10px;"></div>
                </div>
            `;
        }
        statsHtml += '</div>';

        let rowsHtml = '';
        for (let i = 0; i < 6; i++) {
            rowsHtml += `
                <div class="skeleton-table-row">
                    <div class="skeleton-box skeleton-line" style="width: 14px; flex-shrink: 0;"></div>
                    <div class="skeleton-box" style="width: 40px; height: 40px; border-radius: 50%; flex-shrink: 0;"></div>
                    <div style="flex: 1; min-width: 0;">
                        <div class="skeleton-box skeleton-line" style="width: 50%; margin-bottom: 6px;"></div>
                        <div class="skeleton-box skeleton-line" style="width: 30%; height: 10px;"></div>
                    </div>
                    <div class="skeleton-box" style="width: 38px; height: 38px; border-radius: 50%; flex-shrink: 0;"></div>
                    <div class="skeleton-box" style="width: 38px; height: 38px; border-radius: 50%; flex-shrink: 0;"></div>
                    <div class="skeleton-box" style="width: 38px; height: 38px; border-radius: 50%; flex-shrink: 0;"></div>
                </div>
            `;
        }

        const tableHtml = `
            <div style="border: 1px solid var(--border-color); border-radius: 12px; overflow: hidden; background: var(--bg-card); margin-bottom: 20px;">
                <div class="skeleton-table-scroll">
                    <div class="skeleton-table-inner">
                        <div class="skeleton-table-head-att">
                            <div class="skeleton-box skeleton-line" style="width: 14px; height: 11px;"></div>
                            <div class="skeleton-box skeleton-line" style="flex: 1; max-width: 180px; height: 11px;"></div>
                            <div class="skeleton-box skeleton-line" style="width: 44px; height: 11px; margin-left: auto;"></div>
                            <div class="skeleton-box skeleton-line" style="width: 52px; height: 11px;"></div>
                            <div class="skeleton-box skeleton-line" style="width: 52px; height: 11px;"></div>
                        </div>
                        <div>${rowsHtml}</div>
                    </div>
                </div>
            </div>
            <div style="display: flex; justify-content: flex-end;">
                <div class="skeleton-box" style="width: 212px; max-width: 100%; height: 42px; border-radius: 8px;"></div>
            </div>
        `;

        contentHtml = innerTabsHtml + statsHtml + tableHtml;
    } else {
        const searchHtml = `
            <div class="skeleton-sub-toolbar">
                <div class="skeleton-att-group skeleton-sub-group" style="flex: 1;">
                    <div class="skeleton-box skeleton-line" style="width: 82px;"></div>
                    <div class="skeleton-box" style="flex: 1; height: 34px; border-radius: 8px;"></div>
                </div>
                <div class="skeleton-box skeleton-sub-btn" style="width: 158px; height: 36px; border-radius: 8px; margin-left: auto;"></div>
            </div>
        `;

        let cardsHtml = '<div class="skeleton-groups-grid">';
        for (let i = 0; i < 6; i++) {
            cardsHtml += `
                <div class="skeleton-group-card">
                    <div style="display: flex; gap: 12px; align-items: center;">
                        <div class="skeleton-box skeleton-group-avatar" style="width: 48px; height: 48px; border-radius: 12px; flex-shrink: 0;"></div>
                        <div style="flex: 1; min-width: 0;">
                            <div class="skeleton-box skeleton-line" style="width: 65%; margin-bottom: 8px;"></div>
                            <div class="skeleton-box skeleton-line" style="width: 45%; height: 10px;"></div>
                        </div>
                        <div class="skeleton-box skeleton-line" style="width: 50px; height: 31px; border-radius: 12px; flex-shrink: 0;"></div>
                    </div>
                    <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 15px 0;">
                        <div class="skeleton-box" style="height: 41px; border-radius: 8px;"></div>
                        <div class="skeleton-box" style="height: 41px; border-radius: 8px;"></div>
                        <div class="skeleton-box" style="height: 41px; border-radius: 8px;"></div>
                        <div class="skeleton-box" style="height: 41px; border-radius: 8px;"></div>
                    </div>
                    <div class="skeleton-box skeleton-line" style="width: 100%; height: 6px; border-radius: 3px; margin-bottom: 15px;"></div>
                    <div style="display: flex; gap: 8px;">
                        <div class="skeleton-box" style="flex: 1; height: 43px; border-radius: 8px;"></div>
                        <div class="skeleton-box" style="flex: 1; height: 43px; border-radius: 8px;"></div>
                    </div>
                </div>
            `;
        }
        cardsHtml += '</div>';

        contentHtml = searchHtml + cardsHtml;
    }

    // Bot kartasi skeletoni bu yerda YO'Q: u teacher-staff-attendance.js
    // renderSkeleton ichida (har ichki tabda o'z boti).
    skeleton.innerHTML = toolbarHtml + tabsHtml + contentHtml;
    container.appendChild(skeleton);
}

function hideAttendanceSkeleton() {
    const skeleton = document.getElementById('attendanceSkeleton');
    if (skeleton) skeleton.remove();

    const toolbar = document.querySelector('.att-toolbar');
    const mainTabs = document.querySelector('.main-tabs');
    const tabStaff = document.getElementById('tab-content-staff');
    const tabGroups = document.getElementById('tab-content-groups');

    if (toolbar) toolbar.style.display = '';
    if (mainTabs) mainTabs.style.display = 'flex';

    if (tabStaff) tabStaff.style.display = '';
    if (tabGroups) tabGroups.style.display = '';

    // Bot kartasi faqat o'z ichki tabida ko'rinadi
    syncStaffBotCardVisibility();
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
// SIDEBAR & THEME
// ============================================================
function initSidebar() {
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');

    if (!menuToggle || !sidebar) return;

    const newToggle = menuToggle.cloneNode(true);
    menuToggle.parentNode.replaceChild(newToggle, menuToggle);

    newToggle.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        if (sidebar.classList.contains('open')) {
            sidebar.classList.remove('open');
            if (overlay) overlay.classList.remove('show');
        } else {
            sidebar.classList.add('open');
            if (overlay) overlay.classList.add('show');
        }
    });

    if (overlay) {
        const newOverlay = overlay.cloneNode(true);
        overlay.parentNode.replaceChild(newOverlay, overlay);
        newOverlay.addEventListener('click', function(e) {
            e.preventDefault();
            sidebar.classList.remove('open');
            newOverlay.classList.remove('show');
        });
    }
}

function initThemeToggle() {
    const btn = document.getElementById('themeToggleHeader');
    if (!btn) return;
    const html = document.documentElement;

    function updateIcons(theme) {
        const moon = btn.querySelector('.moon-icon');
        const sun = btn.querySelector('.sun-icon');
        if (theme === 'dark') {
            if (moon) moon.style.display = 'none';
            if (sun) sun.style.display = 'block';
        } else {
            if (moon) moon.style.display = 'block';
            if (sun) sun.style.display = 'none';
        }
    }

    const saved = localStorage.getItem('theme') || 'light';
    html.setAttribute('data-theme', saved);
    updateIcons(saved);

    btn.addEventListener('click', () => {
        const cur = html.getAttribute('data-theme');
        const next = cur === 'dark' ? 'light' : 'dark';
        html.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        updateIcons(next);
    });
}

// ============================================================
// TABS LOGIKASI
// ============================================================
function initTabs() {
    document.querySelectorAll('.main-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const tabName = this.dataset.tab;
            switchTab(tabName);
        });
    });
}

function switchTab(tabName) {
    if (activeTab === tabName) return;

    activeTab = tabName;
    localStorage.setItem('attendance-active-tab', tabName);

    document.querySelectorAll('.main-tab').forEach(t => {
        t.classList.toggle('active', t.dataset.tab === tabName);
    });

    document.querySelectorAll('.tab-content').forEach(c => {
        c.style.display = '';
        c.classList.toggle('active', c.id === `tab-content-${tabName}`);
    });

    // Guruhlar tabida bot kartalari ko'rinmasligi kerak
    syncStaffBotCardVisibility();

    // ⭐ renderCurrentTab async — fire-and-forget
    renderCurrentTab();
}

async function renderCurrentTab() {
    if (activeTab === 'staff') {
        if (typeof TeacherStaffAttendance !== 'undefined') {
            await TeacherStaffAttendance.init('staffAttendanceContainer', {
                date: currentDate
            });
        }
    } else if (activeTab === 'groups') {
        renderGroupsTab();
    }
}

// ============================================================
// ⭐ DAVOMAT BOTLARI: Xodimlar boti (faqat Xodimlar ichki tabida)
// va O'qituvchilar boti (faqat O'qituvchilar ichki tabida).
// Backend: /api/settings/{staff,teacher}-bot (GET/PUT/DELETE
// + /verify + /reveal). Kartalar TeacherStaffAttendance.render()
// chizgan slot ichiga (ichki tablar ostida, statistika ustida)
// ko'chiriladi; boshqa tabda ko'rinmaydi (aralashmaydi).
// ============================================================
const BOT_CARD_CONFIGS = [
    {
        prefix: 'staffBot', api: '/api/settings/staff-bot', innerType: 'staff',
        slotId: 'staffBotSlot', title: 'Xodimlar davomat boti',
        who: 'Xodimlar', whoGen: 'xodimlar'
    },
    {
        prefix: 'teacherBot', api: '/api/settings/teacher-bot', innerType: 'teachers',
        slotId: 'teacherBotSlot', title: "O'qituvchilar davomat boti",
        who: "O'qituvchilar", whoGen: "o'qituvchilar"
    }
];
const BOT_STARS = '********';

function botCardEls(cfg) {
    const p = cfg.prefix;
    return {
        card: document.getElementById(p + 'Card'),
        badge: document.getElementById(p + 'Badge'),
        token: document.getElementById(p + 'Token'),
        chatType: document.getElementById(p + 'ChatType'),
        channelId: document.getElementById(p + 'ChannelId'),
        password: document.getElementById(p + 'Password'),
        verifyBtn: document.getElementById(p + 'VerifyBtn'),
        saveBtn: document.getElementById(p + 'SaveBtn'),
        deleteBtn: document.getElementById(p + 'DeleteBtn'),
        status: document.getElementById(p + 'Status'),
        tokenEye: document.getElementById(p + 'TokenEye'),
        tokenEdit: document.getElementById(p + 'TokenEdit'),
        chatTypeEdit: document.getElementById(p + 'ChatTypeEdit'),
        channelIdEdit: document.getElementById(p + 'ChannelIdEdit'),
        passwordEye: document.getElementById(p + 'PasswordEye'),
        passwordEdit: document.getElementById(p + 'PasswordEdit')
    };
}

function detachBotCard(cfg) {
    // Karta slotda turgan bo'lsa, container qayta chizilishidan
    // (innerHTML) oldin uni saqlab qolish uchun tashqariga chiqarib yashiramiz.
    const card = document.getElementById(cfg.prefix + 'Card');
    if (!card) return;
    card.style.display = 'none';
    const container = document.querySelector('.attendance-container');
    if (container && card.parentNode !== container) {
        container.insertBefore(card, container.firstChild);
    }
}
function detachStaffBotCard() { BOT_CARD_CONFIGS.forEach(detachBotCard); }

function syncBotCardsVisibility() {
    BOT_CARD_CONFIGS.forEach(cfg => {
        const card = document.getElementById(cfg.prefix + 'Card');
        if (!card) return;
        const show = activeTab === 'staff' &&
            typeof TeacherStaffAttendance !== 'undefined' &&
            TeacherStaffAttendance._currentType === cfg.innerType;
        const slot = document.getElementById(cfg.slotId);
        if (show && slot) {
            if (card.parentNode !== slot) slot.appendChild(card);
            card.style.display = '';
        } else {
            detachBotCard(cfg);
        }
    });
}
window.detachStaffBotCard = detachStaffBotCard;
window.syncStaffBotCardVisibility = syncBotCardsVisibility;
window.syncBotCardsVisibility = syncBotCardsVisibility;

function makeBotCard(cfg) {
    const state = {
        settings: {},
        editing: { token: false, chatType: false, channelId: false, password: false },
        revealed: { token: false, password: false }
    };
    const els = () => botCardEls(cfg);

    function setStatus(text, kind) {
        const { status } = els();
        if (!status) return;
        if (!text) { status.style.display = 'none'; status.textContent = ''; return; }
        status.style.display = '';
        status.className = 'staff-bot-status' + (kind ? ' ' + kind : '');
        status.textContent = text;
    }

    // Render uslubi: saqlangan maydon ******** + readonly,
    // ko'z = ko'rish, qalam = shu maydonni tahrirlash (har biriga alohida)
    function applySettings(s) {
        const e = els();
        if (!e.badge || !e.token || !e.chatType || !e.channelId || !e.password || !e.deleteBtn) return;
        s = s || {};
        state.settings = s;
        state.editing = { token: false, chatType: false, channelId: false, password: false };
        state.revealed = { token: false, password: false };
        const connected = !!s.botTokenSet;
        e.badge.textContent = connected
            ? 'Ulangan' + (s.botUsername ? ' @' + s.botUsername : '')
            : 'Sozlanmagan';
        e.badge.classList.toggle('connected', connected);

        e.token.type = 'password';
        e.token.value = connected ? BOT_STARS : '';
        e.token.placeholder = '123456789:ABCdef...';
        e.token.readOnly = connected;
        if (e.tokenEye) { e.tokenEye.style.display = connected ? '' : 'none'; e.tokenEye.innerHTML = '<i class="fas fa-eye"></i>'; e.tokenEye.classList.remove('active'); }
        if (e.tokenEdit) { e.tokenEdit.style.display = connected ? '' : 'none'; e.tokenEdit.classList.remove('active'); }

        e.chatType.value = s.channelType === 'group' ? 'group' : 'channel';
        e.chatType.disabled = connected;
        if (e.chatTypeEdit) { e.chatTypeEdit.style.display = connected ? '' : 'none'; e.chatTypeEdit.classList.remove('active'); }

        e.channelId.value = s.channelId || '';
        e.channelId.readOnly = connected;
        if (e.channelIdEdit) { e.channelIdEdit.style.display = connected ? '' : 'none'; e.channelIdEdit.classList.remove('active'); }

        e.password.type = 'password';
        e.password.value = s.botPasswordSet ? BOT_STARS : '';
        e.password.placeholder = 'Parol qo\'yilmasa bo\'sh qoldiring';
        e.password.readOnly = !!s.botPasswordSet;
        if (e.passwordEye) { e.passwordEye.style.display = s.botPasswordSet ? '' : 'none'; e.passwordEye.innerHTML = '<i class="fas fa-eye"></i>'; e.passwordEye.classList.remove('active'); }
        if (e.passwordEdit) { e.passwordEdit.style.display = s.botPasswordSet ? '' : 'none'; e.passwordEdit.classList.remove('active'); }

        e.deleteBtn.style.display = connected ? '' : 'none';
    }

    function toggleFieldEdit(field) {
        const e = els();
        const map = {
            token: { input: e.token, btn: e.tokenEdit, placeholder: 'Yangi bot token kiriting' },
            chatType: { input: e.chatType, btn: e.chatTypeEdit },
            channelId: { input: e.channelId, btn: e.channelIdEdit, placeholder: '-1001234567890 yoki @kanal_nomi' },
            password: { input: e.password, btn: e.passwordEdit, placeholder: 'Yangi kirish paroli (ixtiyoriy)' }
        };
        const m = map[field];
        if (!m || !m.input) return;
        if (state.editing[field]) {
            applySettings(state.settings);
            return;
        }
        state.editing[field] = true;
        if (m.btn) m.btn.classList.add('active');
        if (field === 'chatType') {
            m.input.disabled = false;
        } else {
            m.input.readOnly = false;
            if (field === 'token' || field === 'password') {
                m.input.value = '';
                m.input.type = 'password';
                state.revealed[field] = false;
                const eye = field === 'token' ? e.tokenEye : e.passwordEye;
                if (eye) { eye.innerHTML = '<i class="fas fa-eye"></i>'; eye.classList.remove('active'); }
            }
            if (m.placeholder) m.input.placeholder = m.placeholder;
        }
        m.input.focus();
        if (m.input.select) m.input.select();
    }

    async function toggleReveal(field) {
        const e = els();
        const input = field === 'token' ? e.token : e.password;
        const eye = field === 'token' ? e.tokenEye : e.passwordEye;
        if (!input) return;
        if (state.editing[field]) {
            const show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            if (eye) { eye.innerHTML = show ? '<i class="fas fa-eye-slash"></i>' : '<i class="fas fa-eye"></i>'; eye.classList.toggle('active', show); }
            return;
        }
        if (state.revealed[field]) {
            state.revealed[field] = false;
            input.value = BOT_STARS;
            input.type = 'password';
            if (eye) { eye.innerHTML = '<i class="fas fa-eye"></i>'; eye.classList.remove('active'); }
            return;
        }
        if (eye) eye.disabled = true;
        try {
            const res = await API.post(cfg.api + '/reveal', {
                field: field === 'token' ? 'botToken' : 'botPassword'
            });
            if (res && res.success && res.value) {
                state.revealed[field] = true;
                input.value = res.value;
                input.type = 'text';
                if (eye) { eye.innerHTML = '<i class="fas fa-eye-slash"></i>'; eye.classList.add('active'); }
            } else {
                setStatus('❌ ' + ((res && res.message) || 'Ko\'rsatib bo\'lmadi'), 'err');
            }
        } catch (err) {
            setStatus('❌ Tarmoq xatosi: ' + (err.message || err), 'err');
        } finally {
            if (eye) eye.disabled = false;
        }
    }

    async function loadSettings() {
        try {
            const res = await API.get(cfg.api, {}, false);
            if (res && res.success) applySettings(res.settings);
            else applySettings({});
        } catch (err) {
            applySettings({});
        }
    }

    function payload() {
        const e = els();
        return {
            botToken: state.editing.token || !state.settings.botTokenSet ? e.token.value.trim() : BOT_STARS,
            channelType: e.chatType.value,
            channelId: e.channelId.value.trim(),
            botPassword: state.editing.password || !state.settings.botPasswordSet ? e.password.value.trim() : BOT_STARS
        };
    }

    async function withBusy(fn) {
        const e = els();
        [e.verifyBtn, e.saveBtn, e.deleteBtn].forEach(b => { if (b) b.disabled = true; });
        try { await fn(); } finally {
            [e.verifyBtn, e.saveBtn, e.deleteBtn].forEach(b => { if (b) b.disabled = false; });
        }
    }

    function init() {
        const e = els();
        if (!e.badge || !e.verifyBtn || !e.saveBtn || !e.deleteBtn) return;
        loadSettings();

        if (e.tokenEye) e.tokenEye.addEventListener('click', () => toggleReveal('token'));
        if (e.passwordEye) e.passwordEye.addEventListener('click', () => toggleReveal('password'));
        if (e.tokenEdit) e.tokenEdit.addEventListener('click', () => toggleFieldEdit('token'));
        if (e.chatTypeEdit) e.chatTypeEdit.addEventListener('click', () => toggleFieldEdit('chatType'));
        if (e.channelIdEdit) e.channelIdEdit.addEventListener('click', () => toggleFieldEdit('channelId'));
        if (e.passwordEdit) e.passwordEdit.addEventListener('click', () => toggleFieldEdit('password'));

        e.verifyBtn.addEventListener('click', () => withBusy(async () => {
            setStatus('Tekshirilmoqda...');
            try {
                const res = await API.post(cfg.api + '/verify', payload());
                if (res && res.success) {
                    setStatus(res.message, 'ok');
                    if (res.channelType) els().chatType.value = res.channelType;
                } else {
                    setStatus('❌ ' + ((res && res.message) || 'Tekshirib bo\'lmadi'), 'err');
                }
            } catch (err) {
                setStatus('❌ Tarmoq xatosi: ' + (err.message || err), 'err');
            }
        }));

        e.saveBtn.addEventListener('click', () => withBusy(async () => {
            setStatus('Saqlanmoqda...');
            try {
                const res = await API.put(cfg.api, payload());
                if (res && res.success) {
                    const s = res.settings || {};
                    setStatus('✅ Bot ulandi' + (s.botUsername ? ': @' + s.botUsername : '') +
                        (s.channelTitle ? ' — ' + s.channelTitle : '') +
                        '. ' + cfg.who + ' davomati endi shu bot orqali yuboriladi.', 'ok');
                    showToast(cfg.title + ' ulandi!', 'success');
                    await loadSettings();
                } else {
                    setStatus('❌ ' + ((res && res.message) || 'Saqlab bo\'lmadi'), 'err');
                }
            } catch (err) {
                setStatus('❌ Tarmoq xatosi: ' + (err.message || err), 'err');
            }
        }));

        e.deleteBtn.addEventListener('click', async () => {
            if (typeof appConfirm === 'function') {
                if (!(await appConfirm(cfg.title + 'ni uzasizmi? Bot qayta ulanmaguncha ' + cfg.whoGen + ' davomati Telegramga yuborilmaydi.'))) return;
            }
            await withBusy(async () => {
                try {
                    const res = await API.delete(cfg.api);
                    if (res && res.success) {
                        setStatus('Bot uzildi. ' + cfg.who + ' davomati Telegramga yuborilmaydi.', 'ok');
                        applySettings({});
                    } else {
                        setStatus('❌ ' + ((res && res.message) || 'Uzib bo\'lmadi'), 'err');
                    }
                } catch (err) {
                    setStatus('❌ Tarmoq xatosi: ' + (err.message || err), 'err');
                }
            });
        });
    }

    return { init, loadSettings };
}

const botCards = BOT_CARD_CONFIGS.map(makeBotCard);
function initStaffBotCard() { botCards.forEach(c => c.init()); }

// ============================================================
// DOMContentLoaded
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Attendance sahifasi yuklanmoqda (v9.8 - Skeleton)...');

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
    initTabs();
    try { initStaffBotCard(); } catch (err) { console.error('Bot kartasi init xatosi:', err); }

    const dateInput = document.getElementById('attendanceDate');
    if (dateInput) {
        dateInput.value = currentDate;
        dateInput.addEventListener('change', async (e) => {
            currentDate = e.target.value;
            await loadGroupsData();
            renderCurrentTab();
        });
    }

    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', async () => {
            await loadGroupsData();
            renderCurrentTab();
        });
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            if (await appConfirm('Haqiqatan ham chiqmoqchisiz?')) Auth.logout();
        });
    }

    const savedTab = localStorage.getItem('attendance-active-tab');
    if (savedTab && ['staff', 'groups'].includes(savedTab)) {
        activeTab = savedTab;
    }

    document.querySelectorAll('.main-tab').forEach(t => {
        t.classList.toggle('active', t.dataset.tab === activeTab);
    });
    document.querySelectorAll('.tab-content').forEach(c => {
        c.classList.toggle('active', c.id === `tab-content-${activeTab}`);
    });

    // ⭐ SKELETONNI DARHOL KO'RSATISH (aktiv tabga qarab)
    showAttendanceSkeleton(activeTab);

    try {
        // ⭐ Guruhlar ma'lumotini yuklash
        await loadGroupsData();

        // ⭐ Aktiv tabni render qilish (await bilan)
        await renderCurrentTab();
    } catch (err) {
        console.error('Davomat yuklash xatosi:', err);
    } finally {
        // ⭐ Skeletni yashirish (xato bo'lsa ham sahifa qora qolmasin)
        hideAttendanceSkeleton();
    }
    showGlassToast('Davomat yuklandi');

    console.log('✅ Attendance sahifasi yuklandi');
});

// ============================================================
// GURUHLAR MA'LUMOTINI YUKLASH
// ============================================================
async function loadGroupsData() {
    console.log('📊 Guruhlar yuklanmoqda:', currentDate);

    window._groupsLoaded = false;

    try {
        const earliestDate = new Date();
        earliestDate.setFullYear(earliestDate.getFullYear() - 5);
        const latestDate = new Date();
        latestDate.setFullYear(latestDate.getFullYear() + 1);

        const [groupsRes, attendancesRes] = await Promise.all([
            API.getGroups(),
            API.getAttendances({
                dateFrom: earliestDate.toISOString().split('T')[0],
                dateTo: latestDate.toISOString().split('T')[0]
            })
        ]);

        if (groupsRes && groupsRes.success) {
            allGroups = groupsRes.data || [];
        } else {
            console.warn('⚠️ Guruhlar yuklanmadi:', groupsRes?.message);
            allGroups = [];
        }

        if (attendancesRes && attendancesRes.success) {
            const rawAttendances = attendancesRes.data || [];
            allAttendances = deduplicateAttendances(rawAttendances);
        } else {
            allAttendances = [];
        }

        await loadGroupLocks();
        window._groupsLoaded = true;
        updateTabBadges();

    } catch (error) {
        console.error('❌ Yuklash xatosi:', error);
        showToast('Tarmoq xatosi! Iltimos, sahifani yangilang.', 'error');
        window._groupsLoaded = true;
        allGroups = [];
        allAttendances = [];
    }
}

// Guruhlar davomati muzlaganmi (yuborilganmi) — karta tugmalari uchun
window._groupLocks = window._groupLocks || {};
async function loadGroupLocks() {
    window._groupLocks = {};
    await Promise.all((allGroups || []).map(async (group) => {
        try {
            const res = await API.get(`/api/groups/${group._id}/attendance/lock-status`, { date: currentDate }, false);
            if (res && res.success && res.locked) window._groupLocks[group._id] = res.lock;
        } catch (e) { /* lock o'qilmasa karta oddiy holatda qoladi */ }
    }));
}

window.unlockGroupAttendance = async function(groupId) {
    const lock = window._groupLocks?.[groupId];
    const warn = (typeof attLockWarnText === 'function')
        ? attLockWarnText(lock)
        : 'Diqqat! Telegramdagi xabarlar o\'chiriladi. Davom etasizmi?';
    if (typeof appConfirm === 'function' && !(await appConfirm(warn))) return;
    try {
        const res = await API.post('/api/attendances/unlock', {
            date: currentDate, lockType: 'students', groupId
        });
        if (res && res.success) {
            showToast('✅ Tahrirlash uchun ochildi! Telegramdagi xabarlar o\'chirildi.', 'success');
            await loadGroupsData();
            renderGroupsTab();
        } else {
            showToast('❌ ' + ((res && res.message) || 'Ochib bo\'lmadi!'), 'error');
            if (res && res.editExpired) { await loadGroupsData(); renderGroupsTab(); }
        }
    } catch (error) {
        showToast('❌ Tarmoq xatosi: ' + (error.message || error), 'error');
    }
};

function updateTabBadges() {
    const groupsBadge = document.getElementById('groupsTabBadge');
    if (groupsBadge) groupsBadge.textContent = allGroups.length;
}

// ============================================================
// GURUH STATISTIKASI
// ============================================================
function calculateGroupStats(group) {
    const selectedDate = currentDate;
    const groupStudentIds = (group.students || []).map(s => String(s));
    const groupIdStr = String(group._id);

    const selectedDateAttendances = allAttendances.filter(a => {
        if (a.date !== selectedDate) return false;
        if (!a.studentId) return false;
        if (a.groupId) return String(a.groupId) === groupIdStr;
        return groupStudentIds.includes(String(a.studentId));
    });

    const studentStatusMap = new Map();

    selectedDateAttendances.forEach(a => {
        const sid = String(a.studentId);
        const existing = studentStatusMap.get(sid);

        if (!existing) {
            studentStatusMap.set(sid, a);
        } else {
            const existingTime = new Date(existing.updatedAt || existing.createdAt || 0).getTime();
            const currentTime = new Date(a.updatedAt || a.createdAt || 0).getTime();

            if (a.attendance === 'present' && existing.attendance !== 'present') {
                studentStatusMap.set(sid, a);
            } else if (a.attendance !== 'present' && existing.attendance === 'present') {
                // Eski present qoladi
            } else if (currentTime > existingTime) {
                studentStatusMap.set(sid, a);
            }
        }
    });

    // Faqat guruhning hozirgi a'zolari hisoblanadi (chiqib ketgan o'quvchi
    // eski davomat yozuvi hisoblagichlarni Jami'dan oshirib yubormasin)
    const uniqueAttendances = Array.from(studentStatusMap.values())
        .filter(a => groupStudentIds.length === 0 || groupStudentIds.includes(String(a.studentId)));

    const total = groupStudentIds.length;
    const present = uniqueAttendances.filter(a => a.attendance === 'present').length;
    const absent = uniqueAttendances.filter(a => a.attendance === 'absent').length;
    const reason = uniqueAttendances.filter(a => a.attendance === 'absent_reason').length;
    const notMarked = Math.max(0, total - uniqueAttendances.length);

    const marked = uniqueAttendances.length;
    const percent = total > 0 ? Math.round((marked / total) * 100) : 0;

    let level = 'low';
    if (percent >= 85) level = 'high';
    else if (percent >= 50) level = 'medium';

    return { total, present, absent, reason, notMarked, marked, percent, level };
}

// ============================================================
// GURUHLAR TAB RENDER
// ============================================================
function renderGroupsTab() {
    const container = document.getElementById('groupsGrid');
    if (!container) return;

    if (!window._groupsLoaded) {
        container.innerHTML = `
            <div class="att-empty" style="grid-column:1/-1; padding: 50px 20px;">
                <div class="loading-spinner" style="border-top-color: var(--text-primary);"></div>
                <p style="margin-top: 15px; color: var(--text-muted);">Yuklanmoqda...</p>
            </div>
        `;
        return;
    }

    let groups = allGroups.slice();

    if (groups.length === 0) {
        container.innerHTML = `
            <div class="att-empty" style="grid-column:1/-1; padding: 50px 20px;">
                <i class="fas fa-users-cog" style="font-size:3rem;opacity:0.3;margin-bottom:12px; color: var(--text-muted);"></i>
                <p style="color: var(--text-muted);">Hozircha guruhlar yo'q</p>
                <a href="groups.html" class="att-empty-btn" style="margin-top: 15px;">
                    <i class="fas fa-plus"></i> Guruh qo'shish
                </a>
            </div>
        `;
        return;
    }

    container.innerHTML = groups.map(group => {
        const stats = calculateGroupStats(group);

        const isDone = stats.marked > 0;
        const lock = window._groupLocks?.[group._id] || null;
        const lockInfo = lock && typeof attLockInfo === 'function' ? attLockInfo(lock) : null;
        const isLocked = !!lock;
        const canEditLock = !lockInfo || lockInfo.canEdit;

        return `
            <div class="group-card-att" data-group-id="${group._id}">
                <div class="group-card-att-header">
                    <div class="group-avatar-att">
                        ${(group.name || 'G').charAt(0).toUpperCase()}
                    </div>
                    <div class="group-info-att">
                        <div class="group-name-att" title="${escapeHtml(group.name)}">${escapeHtml(group.name)}</div>
                        <div class="group-teacher-att">
                            <i class="fas fa-chalkboard-teacher"></i>
                            ${escapeHtml(group.teacherName || 'Ustoz yo\'q')}
                        </div>
                    </div>
                    <div class="group-percent-badge ${stats.level}">${stats.percent}%</div>
                </div>

                <div class="group-stats-att" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 15px 0;">
                    <div class="stat-att" style="background: var(--bg-hover); padding: 10px; border-radius: 8px; text-align: center;">
                        <div class="stat-att-value" style="font-size: 1.1rem; font-weight: 700; color: var(--text-primary);">${stats.total}</div>
                        <div class="stat-att-label" style="font-size: 0.65rem; color: var(--text-muted);">Jami</div>
                    </div>
                    <div class="stat-att" style="background: rgba(52, 199, 89, 0.1); padding: 10px; border-radius: 8px; text-align: center;">
                        <div class="stat-att-value" style="font-size: 1.1rem; font-weight: 700; color: #34c759;">${stats.present}</div>
                        <div class="stat-att-label" style="font-size: 0.65rem; color: #34c759;">Keldi</div>
                    </div>
                    <div class="stat-att" style="background: rgba(255, 149, 0, 0.1); padding: 10px; border-radius: 8px; text-align: center;">
                        <div class="stat-att-value" style="font-size: 1.1rem; font-weight: 700; color: #ff9500;">${stats.reason}</div>
                        <div class="stat-att-label" style="font-size: 0.65rem; color: #ff9500;">Sababli</div>
                    </div>
                    <div class="stat-att" style="background: rgba(255, 59, 48, 0.1); padding: 10px; border-radius: 8px; text-align: center;">
                        <div class="stat-att-value" style="font-size: 1.1rem; font-weight: 700; color: #ff3b30;">${stats.absent}</div>
                        <div class="stat-att-label" style="font-size: 0.65rem; color: #ff3b30;">Kelmadi</div>
                    </div>
                </div>

                <div class="group-progress-bar-wrap" style="height: 6px; background: var(--bg-hover); border-radius: 3px; overflow: hidden; margin-bottom: 15px;">
                    <div class="group-progress-bar-fill ${stats.level}" style="width:${stats.percent}%; height: 100%; border-radius: 3px; background: ${stats.level === 'high' ? '#34c759' : stats.level === 'medium' ? '#ff9500' : '#ff3b30'};"></div>
                </div>

                ${isLocked ? `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;padding:8px 12px;border-radius:8px;background:rgba(52,199,89,.1);border:1px solid rgba(52,199,89,.3);color:var(--text-muted);font-size:0.78rem;">
                    <i class="fas fa-lock" style="color:#34c759;"></i>
                    <span>${canEditLock
                        ? 'Yuborilgan va muzlatilgan · ' + (typeof attLockDeadlineText === 'function' ? attLockDeadlineText(lock) : 'Keyingi darsgacha tahrirlash mumkin.')
                        : 'To\'liq muzlagan (keyingi dars vaqti o\'tgan)'}</span>
                </div>` : ''}
                <div class="group-actions-row" style="display:flex; gap:8px;">
                    <button class="btn-group-davomat"
                            onclick="window.openDavomatModal('${group._id}')"
                            style="flex:1; padding: 12px; background: ${isDone ? 'linear-gradient(180deg, #34c759 0%, #2fb350 100%)' : 'var(--text-primary)'}; color: ${isDone ? '#fff' : 'var(--bg-primary)'}; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s;">
                        <i class="fas fa-${isLocked ? 'lock' : (isDone ? 'edit' : 'clipboard-check')}"></i>
                        <span>${isLocked ? 'Ko\'rish' : (isDone ? 'Tahrirlash' : 'Davomat qilish')}</span>
                    </button>
                    ${isLocked
                        ? (canEditLock ? `<button class="btn-group-telegram" id="groupSendBtn-${group._id}"
                            onclick="window.unlockGroupAttendance('${group._id}')"
                            title="Telegramdagi xabarlarni o'chirish va tahrirlash uchun ochish"
                            style="flex:1; padding: 12px; background: var(--text-primary); color: var(--bg-primary); border: none; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s;">
                        <i class="fas fa-edit"></i>
                        <span>Tahrirlash</span>
                    </button>` : '')
                        : `<button class="btn-group-telegram" id="groupSendBtn-${group._id}"
                            onclick="window.sendGroupAttendanceTelegram('${group._id}')"
                            title="Saqlangan davomatni Telegramga yuborish"
                            style="flex:1; padding: 12px; background: #229ED9; color: #fff; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s;">
                        <i class="fab fa-telegram-plane"></i>
                        <span>Telegramga yuborish</span>
                    </button>`}
                </div>
            </div>
        `;
    }).join('');
}

// ============================================================
// DAVOMAT MODAL OCHISH
// ============================================================
window.openDavomatModal = function(groupId) {
    if (typeof DavomatModal === 'undefined') {
        showToast('Davomat modali yuklanmagan! Sahifani yangilang.', 'error');
        return;
    }

    DavomatModal.open({
        groupId: groupId,
        date: currentDate,
        onSave: async (result) => {
            await loadGroupsData();
            renderGroupsTab();
        }
    });
};

// Guruh kartasidan Telegramga yuborish (saqlangan davomat bazadan olinadi)
window.sendGroupAttendanceTelegram = async function(groupId) {
    const group = allGroups.find(g => String(g._id) === String(groupId));
    const stats = group ? calculateGroupStats(group) : null;
    if (stats && stats.marked === 0) {
        showToast('Avval davomatni belgilang va Saqlang!', 'error');
        return;
    }
    if (typeof appConfirm === 'function') {
        if (!(await appConfirm(`"${group ? group.name : 'Guruh'}" davomatini Telegramga yuborishni tasdiqlaysizmi?`))) return;
    }
    const btn = document.getElementById(`groupSendBtn-${groupId}`);
    const originalHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Yuborilmoqda...'; }
    try {
        const res = await API.post(`/api/groups/${groupId}/attendance/send`, { date: currentDate });
        if (res.success) {
            const r = res.result || {};
            let msg = '✅ Davomat Telegramga yuborildi!';
            msg += `\n📢 Kanal/guruh: ${r.channel?.sent || r.group?.sent ? '✅' : '—'}`;
            msg += `\n👥 O'quvchilar: ${r.students?.sent || 0} yuborildi`;
            if (r.students?.failed > 0) msg += `, ${r.students.failed} xato`;
            if (r.students?.skipped > 0) msg += `, ${r.students.skipped} o'tkazildi (botga ulanmagan)`;
            msg += `\n👨‍🏫 O'qituvchi: ${r.teacher?.sent ? '✅' : '—'}`;
            showToast(msg + '\n🔒 Davomat muzlatildi. ' + (typeof attLockDeadlineText === 'function' ? attLockDeadlineText(res.lock) : 'Keyingi darsgacha tahrirlash mumkin.'), 'success');
            await loadGroupsData();
            renderGroupsTab();
        } else {
            showToast('❌ ' + (res.message || 'Yuborishda xatolik!') + ((res.error && !(res.message||'').includes(res.error)) ? ` (${res.error})` : '') + ((res.result?.channel?.error && !(res.message||'').includes(res.result.channel.error)) ? `\nKanal: ${res.result.channel.error}` : ''), 'error');
        }
    } catch (error) {
        showToast('❌ Tarmoq xatosi: ' + (error.message || error), 'error');
    } finally {
        if (btn && document.body.contains(btn)) { btn.disabled = false; btn.innerHTML = originalHtml; }
    }
};

// ============================================================
// TOAST XABAR
// ============================================================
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
    }, type === 'success' ? 2500 : 4000);
}

console.log('✅ attendance.js yuklandi (v9.8 — Skeleton Loading + Glassmorphism)');
