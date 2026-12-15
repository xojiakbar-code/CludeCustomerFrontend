// ============================================================
// NOTIFICATIONS PAGE - Admin Main (TO'LIQ)
// ============================================================

let allNotifications = [];
let currentFilter = 'all';
let refreshInterval = null;
let notificationsSkeletonShown = false;

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Notifications sahifasi yuklanmoqda...');

    try {
        // Auth tekshirish
        const token = localStorage.getItem('adminToken') || sessionStorage.getItem('adminToken');
        if (!token) {
            window.location.replace('index.html');
            return;
        }

        // User ma'lumotlarini ko'rsatish
        const user = Auth.getUser();
        if (user) {
            const nameEl = document.getElementById('userName');
            const initialEl = document.getElementById('userInitial');
            if (nameEl) nameEl.textContent = Auth.getUserName();
            if (initialEl) initialEl.textContent = Auth.getUserInitial();
        }

        // Xabarlarni yuklash
        await loadNotifications();

        // Har 30 soniyada yangilash
        refreshInterval = setInterval(() => {
            loadNotifications();
        }, 30000);

        // Event listenerlar
        setupListeners();

        console.log('✅ Notifications sahifasi yuklandi!');
    } catch (error) {
        console.error('❌ Notifications yuklash xatosi:', error);
        showError('Notifications yuklashda xatolik: ' + error.message);
    }
});

// ============================================================
// ⭐ TOSHKENT VAQTI BILAN SANANI FORMATLASH (sekundigacha)
// ============================================================
function formatDateTimeTashkent(date) {
    if (!date) return 'Noma\'lum vaqt';
    try {
        const d = new Date(date);
        if (isNaN(d.getTime())) return 'Noma\'lum vaqt';
        
        // Toshkent vaqti (UTC+5)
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
        
        const formatter = new Intl.DateTimeFormat('uz-UZ', options);
        const parts = formatter.formatToParts(d);
        
        const dateObj = {};
        parts.forEach(part => {
            dateObj[part.type] = part.value;
        });
        
        const monthNames = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
        const monthNum = parseInt(dateObj.month);
        const monthName = monthNames[monthNum - 1] || monthNum;
        
        return `${dateObj.day} ${monthName} ${dateObj.year}, ${dateObj.hour}:${dateObj.minute}:${dateObj.second}`;
    } catch (error) {
        return 'Noma\'lum vaqt';
    }
}

// ============================================================
// ⭐ KUN BO'YICHA FILTRLASH
// ============================================================
function filterByDate(notifications, filter) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const monthAgo = new Date(now);
    monthAgo.setMonth(monthAgo.getMonth() - 1);

    return notifications.filter(notif => {
        const notifDate = new Date((notif.createdAt || notif.createdat));
        
        switch (filter) {
            case 'today':
                return notifDate >= today;
            case 'week':
                return notifDate >= weekAgo;
            case 'month':
                return notifDate >= monthAgo;
            case 'unread':
                return !notif.isRead;
            case 'read':
                return notif.isRead;
            case 'all':
            default:
                return true;
        }
    });
}

// Telefon raqamini qo'ng'iroq havolasiga aylantirish (avval escape)
function linkifyPhone(text) {
    const esc = String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return esc.replace(/(\+?\d[\d\s\-()]{7,}\d)/g, (m) => {
        const tel = m.replace(/[^+\d]/g, '');
        return tel.length >= 9 ? `<a href="tel:${tel}" style="font-weight:700;text-decoration:underline;">📞 ${m}</a>` : m;
    });
}

// ============================================================
// ⭐ XABARLARNI YUKLASH
// ============================================================

// ═══════════════════════════════════════════════════════════
// ⭐ SKELETON (faqat birinchi yuklashda; 30s refreshda eski ro'yxat qoladi)
// Real tuzilma: sana sarlavhasi (37) + notification-item kartalari
// ═══════════════════════════════════════════════════════════
function showNotificationsSkeleton() {
    const container = document.getElementById('notificationsList');
    if (!container || notificationsSkeletonShown) return;
    notificationsSkeletonShown = true;
    if (!document.getElementById('notificationsSkeletonStyles')) {
        const style = document.createElement('style');
        style.id = 'notificationsSkeletonStyles';
        style.textContent = `
            .skeleton-box { background: var(--bg-hover); border-radius: 8px; position: relative; overflow: hidden; }
            .skeleton-box::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.07), transparent); transform: translateX(-100%); animation: notifSkeletonShimmer 1.5s infinite; }
            [data-theme="light"] .skeleton-box::after { background: linear-gradient(90deg, transparent, rgba(0,0,0,0.06), transparent); }
            @keyframes notifSkeletonShimmer { 100% { transform: translateX(100%); } }
            @media (prefers-reduced-motion: reduce) { .skeleton-box::after { animation: none; } }
        `;
        document.head.appendChild(style);
    }
    const item = (lines) => `
        <div class="notification-item" aria-hidden="true">
            <div class="notification-body">
                <div class="skeleton-box" style="width:42%; height:18px; margin-bottom:4px;"></div>
                <div style="margin:4px 0;">${lines.map(w => `<div class="skeleton-box" style="width:${w}%; height:14px; margin-bottom:6px;"></div>`).join('')}</div>
                <div style="display:flex; gap:12px; flex-wrap:wrap; margin-top:6px;">
                    <div class="skeleton-box" style="width:130px; height:13px;"></div>
                    <div class="skeleton-box" style="width:170px; max-width:100%; height:13px;"></div>
                    <div class="skeleton-box" style="width:82px; height:13px;"></div>
                </div>
            </div>
            <div class="notification-actions">
                <div class="skeleton-box" style="width:78px; height:24px; border-radius:6px;"></div>
            </div>
        </div>`;
    container.innerHTML = `
        <div style="margin-bottom:16px;">
            <div style="padding:6px 0; border-bottom:2px solid var(--border-color); margin-bottom:8px; display:flex; align-items:center; gap:8px;">
                <div class="skeleton-box" style="width:160px; height:13px;"></div>
                <div class="skeleton-box" style="width:60px; height:11px;"></div>
            </div>
            ${item([92, 68])}${item([78])}${item([95, 54])}${item([84])}
        </div>`;
}

function hideNotificationsSkeletonOnError() {
    const container = document.getElementById('notificationsList');
    if (container && container.querySelector('.skeleton-box')) {
        container.innerHTML = `
            <div class="notification-empty">
                <i class="fas fa-bell-slash"></i>
                <p>Xabarlar yuklanmadi</p>
            </div>`;
    }
}

async function loadNotifications() {
    showNotificationsSkeleton();
    try {
        const token = Auth.getToken();
        if (!token) return;

        const response = await API.get('/api/notifications');
        console.log('📨 Xabarlar javobi:', response);

        if (response.success) {
            allNotifications = response.data || [];
            renderNotifications(allNotifications);
        } else {
            hideNotificationsSkeletonOnError();
            showError('Xabarlar yuklanmadi: ' + (response.message || 'Noma\'lum xatolik'));
        }
    } catch (error) {
        console.error('❌ Xabarlarni yuklash xatosi:', error);
        hideNotificationsSkeletonOnError();
        showError('Xatolik yuz berdi: ' + error.message);
    }
}

// ============================================================
// ⭐ XABARLARNI KO'RSATISH
// ============================================================
function renderNotifications(notifications) {
    const container = document.getElementById('notificationsList');
    if (!container) return;

    // Filtrlash
    const filtered = filterByDate(notifications, currentFilter);

    if (!filtered || filtered.length === 0) {
        const filterLabels = {
            'all': 'Hozircha xabarlar yo\'q',
            'today': 'Bugun xabarlar yo\'q',
            'week': 'Shu hafta xabarlar yo\'q',
            'month': 'Shu oy xabarlar yo\'q',
            'unread': 'O\'qilmagan xabarlar yo\'q',
            'read': 'O\'qilgan xabarlar yo\'q'
        };
        container.innerHTML = `
            <div class="notif-empty">
                <i class="fas fa-bell-slash"></i>
                <p>${filterLabels[currentFilter] || 'Xabarlar yo\'q'}</p>
                <p class="sub-text">Sizga yuborilgan xabarlar shu yerda ko\'rinadi</p>
            </div>
        `;
        return;
    }

    // ⭐ Xabarlarni sana bo'yicha guruhlash
    const grouped = {};
    filtered.forEach(notif => {
        const date = new Date((notif.createdAt || notif.createdat));
        const dateKey = formatUzDate(date);
        if (!grouped[dateKey]) grouped[dateKey] = [];
        grouped[dateKey].push(notif);
    });

    // ⭐ Admin-Main ekanligini tekshirish
    const user = Auth.getUser();
    const isAdminMain = user?.role === 'admin_main';

    let html = '';
    Object.keys(grouped).forEach(dateKey => {
        html += `
            <div class="notification-date-group">
                <div class="date-header">
                    <i class="fas fa-calendar"></i> ${dateKey}
                    <span style="font-size: 0.65rem; font-weight: 400; color: var(--text-muted); margin-left: 8px;">
                        ${grouped[dateKey].length} ta xabar
                    </span>
                </div>
        `;

        grouped[dateKey].forEach(notif => {
            const isUnread = !notif.isRead;
            const sentByName = notif.sentByName || 'Admin';
            const recipientName = notif.recipientName || 'Barcha adminlar';
            const formattedDate = formatDateTimeTashkent((notif.createdAt || notif.createdat));
            const isSentByMe = notif.sentBy === user?._id;

            html += `
                <div class="notification-item ${isUnread ? 'unread' : ''}">
                    <div class="notification-body">
                        <span class="notification-title">${notif.title || 'Xabar'}</span>
                        <p class="notification-message">${linkifyPhone(notif.message || '')}</p>
                        <div class="notification-meta">
                            <span><i class="fas fa-user"></i> ${isSentByMe ? '✉️ Yuborgan: Men' : '✉️ Yuborgan: ' + sentByName}</span>
                            <span><i class="fas fa-user-check"></i> 📬 Qabul qiluvchi: ${recipientName}</span>
                            <span><i class="fas fa-clock"></i> ${formattedDate}</span>
                            <span><i class="fas fa-circle" style="color: ${isUnread ? '#007aff' : '#34c759'}; font-size: 0.5rem;"></i> ${isUnread ? 'O\'qilmagan' : 'O\'qilgan'}</span>
                        </div>
                    </div>
                    <div class="notification-actions">
                        ${!isAdminMain && isUnread ? `
                            <button class="btn-read" data-id="${notif._id}">
                                <i class="fas fa-check"></i> O'qildi
                            </button>
                        ` : ''}
                        ${isAdminMain ? `
                            <button class="btn-delete" data-id="${notif._id}">
                                <i class="fas fa-trash"></i> O'chirish
                            </button>
                        ` : ''}
                        ${isUnread && isAdminMain ? `
                            <span class="read-label">⏳ O'qilmagan</span>
                        ` : ''}
                        ${notif.isRead ? `
                            <span class="read-label">✓ O'qilgan</span>
                        ` : ''}
                    </div>
                </div>
            `;
        });

        html += `</div>`;
    });

    container.innerHTML = html;

    // ⭐ O'qilgan deb belgilash (Admin-Customer)
    document.querySelectorAll('.btn-read').forEach(btn => {
        btn.addEventListener('click', async function(e) {
            e.stopPropagation();
            const id = this.dataset.id;
            await markAsRead(id);
        });
    });

    // ⭐ Xabarni o'chirish (Admin-Main)
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', async function(e) {
            e.stopPropagation();
            const id = this.dataset.id;
            if (!(await appConfirm('Haqiqatan ham bu xabarni o\'chirmoqchimisiz?'))) return;
            await deleteNotification(id);
        });
    });
}

// ============================================================
// ⭐ XABARNI O'QILGAN DEB BELGILASH
// ============================================================
async function markAsRead(id) {
    try {
        const response = await API.post(`/api/notifications/${id}/read`);
        if (response.success) {
            showSuccess('Xabar o\'qilgan deb belgilandi!');
            await loadNotifications();
        } else {
            showError(response.message || 'Xatolik yuz berdi!');
        }
    } catch (error) {
        console.error('❌ Xatolik:', error);
        showError('Xabarni o\'qilgan deb belgilashda xatolik!');
    }
}

// ============================================================
// ⭐ XABARNI O'CHIRISH (FAQAT ADMIN-MAIN)
// ============================================================
async function deleteNotification(id) {
    try {
        const response = await API.delete(`/api/notifications/${id}`);
        if (response.success) {
            showSuccess('Xabar o\'chirildi!');
            await loadNotifications();
        } else {
            showError(response.message || 'Xatolik yuz berdi!');
        }
    } catch (error) {
        console.error('❌ Xatolik:', error);
        showError('Xabarni o\'chirishda xatolik!');
    }
}

// ============================================================
// ⭐ BARCHA XABARLARNI O'QILGAN DEB BELGILASH
// ============================================================
async function markAllAsRead() {
    try {
        const token = Auth.getToken();
        if (!token) return;

        const response = await fetch('https://cloud-api-lb.xojiakbarxasanboyev28.workers.dev/api/notifications/mark-all-read', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        if (response.ok && data.success) {
            showSuccess('Barcha xabarlar o\'qilgan deb belgilandi!');
            await loadNotifications();
        } else {
            showError(data.message || 'Xatolik yuz berdi!');
        }
    } catch (error) {
        console.error('❌ Xatolik:', error);
        showError('Xatolik yuz berdi: ' + error.message);
    }
}

// ============================================================
// ⭐ FILTER TUGMALARI
// ============================================================
function updateFilterButtons() {
    document.querySelectorAll('.filter-pill').forEach(btn => {
        btn.classList.remove('active');
        const filter = btn.dataset.filter;
        if (filter === currentFilter) {
            btn.classList.add('active');
        }
    });
}

// ============================================================
// ⭐ EVENT LISTENERLAR
// ============================================================
function setupListeners() {
    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        const newLogoutBtn = logoutBtn.cloneNode(true);
        logoutBtn.parentNode.replaceChild(newLogoutBtn, logoutBtn);
        newLogoutBtn.addEventListener('click', async function(e) {
            e.preventDefault();
            e.stopPropagation();
            if (await appConfirm('Haqiqatan ham chiqmoqchimisiz?')) {
                Auth.logout();
            }
        });
    }

    // Filter - Barchasi
    const filterAll = document.getElementById('filterAll');
    if (filterAll) {
        filterAll.addEventListener('click', function() {
            currentFilter = 'all';
            updateFilterButtons();
            renderNotifications(allNotifications);
        });
    }

    // Filter - Bugun
    const filterToday = document.getElementById('filterToday');
    if (filterToday) {
        filterToday.addEventListener('click', function() {
            currentFilter = 'today';
            updateFilterButtons();
            renderNotifications(allNotifications);
        });
    }

    // Filter - Shu hafta
    const filterWeek = document.getElementById('filterWeek');
    if (filterWeek) {
        filterWeek.addEventListener('click', function() {
            currentFilter = 'week';
            updateFilterButtons();
            renderNotifications(allNotifications);
        });
    }

    // Filter - Shu oy
    const filterMonth = document.getElementById('filterMonth');
    if (filterMonth) {
        filterMonth.addEventListener('click', function() {
            currentFilter = 'month';
            updateFilterButtons();
            renderNotifications(allNotifications);
        });
    }

    // Filter - O'qilmagan
    const filterUnread = document.getElementById('filterUnread');
    if (filterUnread) {
        filterUnread.addEventListener('click', function() {
            currentFilter = 'unread';
            updateFilterButtons();
            renderNotifications(allNotifications);
        });
    }

    // Filter - O'qilgan
    const filterRead = document.getElementById('filterRead');
    if (filterRead) {
        filterRead.addEventListener('click', function() {
            currentFilter = 'read';
            updateFilterButtons();
            renderNotifications(allNotifications);
        });
    }

    // Mark all as read
    const markAllRead = document.getElementById('markAllRead');
    if (markAllRead) {
        markAllRead.addEventListener('click', markAllAsRead);
    }

    // Refresh
    const refreshBtn = document.getElementById('refreshNotifications');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', function() {
            loadNotifications();
            showSuccess('Yangilandi!');
        });
    }

    // Sidebar toggle
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768) {
                const isSidebar = sidebar.contains(e.target);
                const isToggle = menuToggle.contains(e.target);
                if (!isSidebar && !isToggle) {
                    sidebar.classList.remove('open');
                }
            }
        });
    }
}

// ============================================================
// ⭐ XATOLIK VA MUVAFFAQIYAT XABARLARI
// ============================================================
function showError(msg) {
    console.error('⚠️ Xatolik:', msg);
    
    const div = document.createElement('div');
    div.style.cssText = `
        position: fixed; top: 20px; right: 20px; z-index: 9999;
        padding: 14px 18px; background: #fef2f2;
        border: 1px solid #fecaca; border-radius: 10px;
        color: #dc2626; max-width: 400px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.1);
        display: flex; align-items: center; gap: 10px;
        font-size: 0.85rem;
        z-index: 10000;
    `;
    div.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${msg}</span>
        <button onclick="this.parentElement.remove()" style="margin-left: auto; background: none; border: none; color: #dc2626; cursor: pointer; font-size: 1.1rem;">×</button>
    `;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 6000);
}

function showSuccess(msg) {
    console.log('✅ Muvaffaqiyat:', msg);
    
    const div = document.createElement('div');
    div.style.cssText = `
        position: fixed; top: 20px; right: 20px; z-index: 9999;
        padding: 14px 18px; background: #ecfdf5;
        border: 1px solid #a7f3d0; border-radius: 10px;
        color: #065f46; max-width: 400px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.1);
        display: flex; align-items: center; gap: 10px;
        font-size: 0.85rem;
        z-index: 10000;
    `;
    div.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${msg}</span>
        <button onclick="this.parentElement.remove()" style="margin-left: auto; background: none; border: none; color: #065f46; cursor: pointer; font-size: 1.1rem;">×</button>
    `;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

// ============================================================
// ⭐ CLEANUP
// ============================================================
window.addEventListener('beforeunload', function() {
    if (refreshInterval) {
        clearInterval(refreshInterval);
        refreshInterval = null;
    }
});

console.log('✅ notifications-page.js yuklandi');
