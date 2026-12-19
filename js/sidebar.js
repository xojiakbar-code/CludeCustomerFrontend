// ============================================================
// SIDEBAR LOADER - Barcha sahifalar uchun
// ⭐ Avtomatik yuklaydi + active link
// ⭐ User info ko'rsatadi
// ⭐ Logout tugmasi
// ⭐ Bildirishnoma badge
// ============================================================

function loadSidebar(activePage = null, containerId = 'sidebarContainer') {
    const container = document.getElementById(containerId);
    if (!container) {
        console.warn('⚠️ Sidebar container topilmadi:', containerId);
        return;
    }

    // ⭐ SIDEBAR HTML
    container.innerHTML = `
        <aside class="sidebar" id="sidebar">
            <div class="sidebar-brand">
                <div class="brand-icon"><i class="fas fa-crown"></i></div>
                <div class="brand-text">
                    <span class="brand-name">CludeCRM</span>
                </div>
            </div>

            <nav class="sidebar-nav">
                <div class="nav-section">
                    <div class="nav-section-title">Asosiy</div>
                    <a href="dashboard.html" class="nav-link" data-page="dashboard">
                        <i class="fas fa-chart-pie"></i>
                        <span data-i18n="dashboard">Dashboard</span>
                    </a>
                    <a href="notifications.html" class="nav-link" data-page="notifications">
                        <i class="fas fa-bell"></i>
                        <span data-i18n="notifications">Bildirishnomalar</span>
                        <span class="sidebar-badge" id="sidebarBadge" style="display: none;">0</span>
                    </a>
                </div>

                <div class="nav-section">
                    <div class="nav-section-title">Xodimlar</div>
                    <a href="teachers.html" class="nav-link" data-page="teachers">
                        <i class="fas fa-chalkboard-teacher"></i>
                        <span data-i18n="teachers">O'qituvchilar</span>
                    </a>
                    <a href="students.html" class="nav-link" data-page="students">
                        <i class="fas fa-graduation-cap"></i>
                        <span data-i18n="students">O'quvchilar</span>
                    </a>
                    <a href="staff.html" class="nav-link" data-page="staff">
                        <i class="fas fa-users"></i>
                        <span data-i18n="staff">Xodimlar</span>
                    </a>
                    <a href="groups.html" class="nav-link" data-page="groups">
                        <i class="fas fa-users-cog"></i>
                        <span>Guruhlar</span>
                    </a>
                </div>

                <div class="nav-section">
                    <div class="nav-section-title">Ta'lim</div>
                    <a href="subjects.html" class="nav-link" data-page="subjects">
                        <i class="fas fa-book"></i>
                        <span data-i18n="subjects">Fanlar</span>
                    </a>
                    <a href="attendance.html" class="nav-link" data-page="attendance">
                        <i class="fas fa-calendar-check"></i>
                        <span data-i18n="attendance">Davomat</span>
                    </a>
                    <a href="qr.html" class="nav-link" data-page="qr"><i class="fas fa-qrcode"></i> <span>QR</span></a>
                    <a href="payments.html" class="nav-link" data-page="payments">
                        <i class="fas fa-money-bill"></i>
                        <span data-i18n="payments">To'lovlar</span>
                    </a>
                    <a href="reports.html" class="nav-link" data-page="reports">
                        <i class="fas fa-file-alt"></i>
                        <span data-i18n="reports">Hisobotlar</span>
                    </a>
                </div>

                <div class="nav-section">
                    <div class="nav-section-title">Boshqaruv</div>
                    <a href="teacher-panel.html" class="nav-link" data-page="teacher-panel" target="_blank">
                        <i class="fas fa-user-tie"></i>
                        <span>O'qituvchi paneli</span>
                        <i class="fas fa-external-link-alt nav-link-external"></i>
                    </a>
                    <a href="all.html" class="nav-link" data-page="all">
                        <img class="luna-nav-logo" src="assets/luna-logo.png?v=20261216b60" alt="Luna"> <span>Luna</span>
                    </a>
                    <a href="settings.html" class="nav-link" data-page="settings">
                        <i class="fas fa-cog"></i>
                        <span data-i18n="settings">Sozlamalar</span>
                    </a>
                </div>
            </nav>

            <div class="sidebar-footer">
                <div class="sidebar-user-info" id="sidebarUserInfo" style="display: none;">
                    <div class="sidebar-user-avatar" id="sidebarUserAvatar">A</div>
                    <div class="sidebar-user-text">
                        <div class="sidebar-user-name" id="sidebarUserName">Admin</div>
                        <div class="sidebar-user-role" id="sidebarUserRole">CludeCRM</div>
                    </div>
                </div>
                <button id="logoutBtn" class="btn-logout" type="button">
                    <i class="fas fa-sign-out-alt"></i>
                    <span data-i18n="logout">Chiqish</span>
                </button>
            </div>
        </aside>

        <div class="sidebar-overlay" id="sidebarOverlay"></div>
    `;

    // ⭐ ACTIVE PAGE
    if (activePage) {
        const activeLink = document.querySelector(`.nav-link[data-page="${activePage}"]`);
        if (activeLink) activeLink.classList.add('active');
    }

    // ⭐ USER INFO
    if (typeof Auth !== 'undefined' && Auth.getUser) {
        const user = Auth.getUser();
        if (user) {
            const userInfoEl = document.getElementById('sidebarUserInfo');
            const avatarEl = document.getElementById('sidebarUserAvatar');
            const nameEl = document.getElementById('sidebarUserName');
            const roleEl = document.getElementById('sidebarUserRole');

            if (userInfoEl) userInfoEl.style.display = 'flex';
            if (avatarEl) avatarEl.textContent = Auth.getUserInitial ? Auth.getUserInitial() : (user.fullName || 'A').charAt(0).toUpperCase();
            if (nameEl) nameEl.textContent = user.fullName || 'Admin';
            if (roleEl) roleEl.textContent = user.role === 'admin_customer' ? 'CludeCRM' : (user.role || 'Admin');
        }
    }

    // ⭐ LOGOUT
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            if (await appConfirm('Haqiqatan ham chiqmoqchimisiz?')) {
                if (typeof Auth !== 'undefined' && Auth.logout) Auth.logout();
            }
        });
    }

    // ⭐ BILDIRISHNOMA BADGE
    setTimeout(updateSidebarBadge, 500);

    // ⭐ SIDEBAR INIT (mobil hamburger)
    if (typeof initSidebar === 'function') {
        initSidebar();
    }
}

// ═══════════════════════════════════════════════════════════
// BILDIRISHNOMA BADGE
// ═══════════════════════════════════════════════════════════
async function updateSidebarBadge() {
    try {
        const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        if (!token) return;

        const baseURL = window.__API_BASE_URL__ || 'https://cloud-api-lb.xojiakbarxasanboyev28.workers.dev';

        const response = await fetch(`${baseURL}/api/notifications`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) return;

        const data = await response.json();
        if (!data.success || !data.data) return;

        const user = typeof Auth !== 'undefined' && Auth.getUser ? Auth.getUser() : null;
        const userId = user?.id || user?._id;

        const myNotifications = data.data.filter(n => {
            if (!n.recipientId) { var rr = n.recipientRole || n.recipientrole; return rr === 'all' || rr === 'admin_customer' || rr === 'admin_main'; }
            if (!userId) return true;
            return String(n.recipientId) === String(userId);
        });

        const unreadCount = myNotifications.filter(n => !n.isRead).length;

        const badge = document.getElementById('sidebarBadge');
        if (badge) {
            if (unreadCount > 0) {
                badge.style.display = 'inline';
                badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
            } else {
                badge.style.display = 'none';
            }
        }
    } catch (error) {
        // Silent fail
    }
}

// ═══════════════════════════════════════════════════════════
// SIDEBAR INIT (mobil)
// ═══════════════════════════════════════════════════════════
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

        const isOpen = sidebar.classList.contains('open');
        if (isOpen) closeSidebar();
        else openSidebar();
    });

    if (overlay) {
        const newOverlay = overlay.cloneNode(true);
        overlay.parentNode.replaceChild(newOverlay, overlay);

        newOverlay.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            closeSidebar();
        });
    }

    sidebar.querySelectorAll('.nav-link, .btn-logout').forEach(link => {
        link.addEventListener('click', function() {
            if (window.innerWidth <= 768) {
                if (this.classList.contains('btn-logout')) return;
                setTimeout(closeSidebar, 100);
            }
        });
    });

    document.addEventListener('click', function(e) {
        if (window.innerWidth > 768) return;
        if (!sidebar.classList.contains('open')) return;
        const isInsideSidebar = sidebar.contains(e.target);
        const isToggle = newToggle.contains(e.target);
        if (!isInsideSidebar && !isToggle) closeSidebar();
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && sidebar.classList.contains('open')) closeSidebar();
    });

    let resizeTimer;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function() {
            if (window.innerWidth > 768 && sidebar.classList.contains('open')) {
                closeSidebar();
            }
        }, 150);
    });

    if (window.innerWidth <= 768) {
        sidebar.classList.remove('open');
        const ov = document.getElementById('sidebarOverlay');
        if (ov) ov.classList.remove('show');
    }

    function openSidebar() {
        sidebar.classList.add('open');
        const ov = document.getElementById('sidebarOverlay');
        if (ov) ov.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    function closeSidebar() {
        sidebar.classList.remove('open');
        const ov = document.getElementById('sidebarOverlay');
        if (ov) ov.classList.remove('show');
        document.body.style.overflow = '';
    }
}

// ⭐ GLOBAL EXPORT
window.loadSidebar = loadSidebar;
window.updateSidebarBadge = updateSidebarBadge;

console.log('✅ sidebar.js yuklandi');
