// ============================================================
// AUTH - ADMIN-CUSTOMER
// ⭐ TUZATILDI: Barcha sahifalarda "Chiqish" tugmasi avtomatik ishlaydi.
// ⭐ TUZATILDI: auth.js endi THEME ga umuman tegmaydi — theme ni faqat theme.js boshqaradi.
// ============================================================

// ============================================================
// appConfirm: native confirm() o'rniga sahifa ichidagi modal.
// Ba'zi brauzer/webview muhitlarida native confirm() dialog
// ko'rsatmasdan darhol false qaytaradi — o'chirish va chiqish
// tugmalari shu sabab "ishlamas" edi. Bu modal har joyda ishlaydi.
// Chaqiruvlar navbat bilan ko'rsatiladi: parallel chaqiruv (masalan,
// o'chirish tugmasini ikki marta bosish) bitta javobni bo'lishmaydi —
// aks holda ikkala chaqiruvchi ham davom etib, DELETE ikki marta
// ketardi (ikkinchisi 404 "Topilmadi!" berardi).
// ============================================================

// ============================================================
// O'zbekcha sana formati (qo'lda) + sidebar badge.
// toLocaleDateString('uz-UZ', {month:'long'}) ayrim muhitlarda
// "2026 M12 15" beradi (uzbek ICU yo'q) — shuning uchun oy
// nomlari qo'lda, kun/oy/yil Toshkent vaqti bo'yicha olinadi.
// ============================================================
var UZ_MONTHS = ['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
function _uzDateParts(date) {
    var d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return null;
    try {
        var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d);
        var o = {};
        parts.forEach(function (p) { o[p.type] = parseInt(p.value, 10); });
        if (o.day && o.month && o.year) return o;
    } catch (e) { /* fallback quyida */ }
    return { day: d.getDate(), month: d.getMonth() + 1, year: d.getFullYear() };
}
function formatUzDate(date) {
    var p = _uzDateParts(date);
    if (!p) return '-';
    return p.day + '-' + UZ_MONTHS[p.month - 1] + ', ' + p.year;
}
function formatUzDateNumeric(date) {
    var p = _uzDateParts(date);
    if (!p) return '-';
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return pad(p.day) + '.' + pad(p.month) + '.' + p.year;
}
window.formatUzDate = formatUzDate;
window.formatUzDateNumeric = formatUzDateNumeric;

// ============================================================
// Sidebar "Bildirishnomalar" badge — barcha sahifalarda.
// Sahifalardagi sidebar qattiq yozilgan va badge elementi yo'q
// edi (faqat dashboard qo'ng'irog'ida chiqardi). Bu yerda badge
// havolaga qo'shiladi va o'qilmaganlar soni yangilanadi.
// ============================================================
function _ensureSidebarBadge() {
    var badge = document.getElementById('sidebarBadge');
    if (badge) return badge;
    var link = document.querySelector('.sidebar a[href="notifications.html"], a.nav-link[href="notifications.html"]');
    if (!link) return null;
    badge = document.createElement('span');
    badge.className = 'sidebar-badge';
    badge.id = 'sidebarBadge';
    badge.style.display = 'none';
    badge.textContent = '0';
    link.appendChild(badge);
    return badge;
}
async function updateSidebarBadgeGlobal() {
    try {
        var badge = _ensureSidebarBadge();
        if (!badge) return;
        var token = (typeof Auth !== 'undefined' && Auth.getToken) ? Auth.getToken()
            : (localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken'));
        if (!token) return;
        var baseURL = (typeof API !== 'undefined' && API.baseURL) || window.__API_BASE_URL__ || 'https://cloud-api-lb.xojiakbarxasanboyev28.workers.dev';
        var response = await fetch(baseURL + '/api/notifications', {
            headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
            cache: 'no-cache'
        });
        if (!response.ok) return;
        var data = await response.json();
        if (!data.success || !data.data) return;
        var user = (typeof Auth !== 'undefined' && Auth.getUser) ? Auth.getUser() : null;
        var userId = user ? (user.id || user._id) : null;
        var unreadCount = data.data.filter(function (n) {
            if (n.isRead) return false;
            if (!n.recipientId) {
                var rr = n.recipientRole || n.recipientrole;
                return rr === 'all' || rr === 'admin_customer' || rr === 'admin_main';
            }
            if (!userId) return true;
            return String(n.recipientId) === String(userId);
        }).length;
        if (unreadCount > 0) {
            badge.style.display = 'inline';
            badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
        } else {
            badge.style.display = 'none';
        }
    } catch (e) { /* jim */ }
}
window.updateSidebarBadgeGlobal = updateSidebarBadgeGlobal;
document.addEventListener('DOMContentLoaded', function () {
    if (/index\.html$/.test(window.location.pathname) || window.location.pathname === '/') return;
    setTimeout(updateSidebarBadgeGlobal, 600);
    setInterval(updateSidebarBadgeGlobal, 60000);
});

let _appConfirmChain = Promise.resolve();
function appConfirm(message, opts) {
    opts = opts || {};
    const run = () => new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.id = 'appConfirmOverlay';
        // z-index toast (99999) va bildirishnoma pufaklaridan (999999) yuqori.
        // margin:auto + overflow-y:auto: past viewportda ham karta markazda
        // qoladi va kerak bo'lsa overlay ichida scroll bo'ladi.
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:10000000;display:flex;padding:16px;overflow-y:auto;box-sizing:border-box;';
        overlay.innerHTML = `
            <div style="background:var(--card-bg,#1e293b);color:var(--text,#f1f5f9);border-radius:14px;max-width:420px;width:100%;margin:auto;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,.4);box-sizing:border-box;max-height:calc(100dvh - 32px);display:flex;flex-direction:column;">
                <div data-role="msg" style="font-size:15px;line-height:1.55;white-space:pre-line;margin-bottom:20px;overflow-y:auto;min-height:0;"></div>
                <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;flex-shrink:0;position:sticky;bottom:0;">
                    <button type="button" data-act="cancel" style="padding:10px 18px;border-radius:9px;border:1px solid rgba(148,163,184,.4);background:transparent;color:inherit;cursor:pointer;font-size:14px;"></button>
                    <button type="button" data-act="ok" style="padding:10px 18px;border-radius:9px;border:none;background:#dc2626;color:#fff;cursor:pointer;font-size:14px;font-weight:600;"></button>
                </div>
            </div>`;
        overlay.querySelector('[data-role="msg"]').textContent = message;
        overlay.querySelector('[data-act="cancel"]').textContent = opts.cancelText || 'Bekor qilish';
        overlay.querySelector('[data-act="ok"]').textContent = opts.okText || 'Ha, davom etish';
        let settled = false;
        const done = (val) => {
            if (settled) return;
            settled = true;
            overlay.remove();
            document.removeEventListener('keydown', onKey);
            resolve(val);
        };
        // Enter alohida ushlanmaydi: fokusdagi tugma (standart "Bekor qilish")
        // Enter/Space ni o'zi bajaradi. Ilgari Enter har doim "Ha" bo'lib,
        // fokus Bekor qilishda bo'lsa ham tasdiqlab yuborardi.
        const onKey = (e) => { if (e.key === 'Escape') done(false); };
        overlay.addEventListener('click', (e) => {
            const act = e.target?.dataset?.act;
            if (act === 'ok') done(true);
            else if (act === 'cancel' || e.target === overlay) done(false);
        });
        document.addEventListener('keydown', onKey);
        document.body.appendChild(overlay);
        overlay.querySelector('[data-act="cancel"]')?.focus();
    });
    const result = _appConfirmChain.then(run, run);
    _appConfirmChain = result.then(() => {}, () => {});
    return result;
}
window.appConfirm = appConfirm;

// Native prompt() o'rniga sahifa ichidagi kiritish modali
function appPrompt(message, defaultValue, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:10000000;display:flex;padding:16px;box-sizing:border-box;';
        overlay.innerHTML = `
            <div style="background:var(--card-bg,#1e293b);color:var(--text,#f1f5f9);border-radius:14px;max-width:420px;width:100%;margin:auto;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,.4);box-sizing:border-box;">
                <div data-role="msg" style="font-size:15px;line-height:1.55;margin-bottom:14px;"></div>
                <input data-role="input" type="text" style="width:100%;box-sizing:border-box;padding:11px 12px;border-radius:9px;border:1px solid rgba(148,163,184,.4);background:transparent;color:inherit;font-size:15px;outline:none;margin-bottom:18px;">
                <div style="display:flex;gap:10px;justify-content:flex-end;">
                    <button type="button" data-act="cancel" style="padding:10px 18px;border-radius:9px;border:1px solid rgba(148,163,184,.4);background:transparent;color:inherit;cursor:pointer;font-size:14px;">Bekor qilish</button>
                    <button type="button" data-act="ok" style="padding:10px 18px;border-radius:9px;border:none;background:#007aff;color:#fff;cursor:pointer;font-size:14px;font-weight:600;">Saqlash</button>
                </div>
            </div>`;
        overlay.querySelector('[data-role="msg"]').textContent = message;
        const input = overlay.querySelector('[data-role="input"]');
        input.type = opts.type || 'text';
        if (opts.placeholder) input.placeholder = opts.placeholder;
        if (opts.autocomplete) input.autocomplete = opts.autocomplete;
        overlay.querySelector('[data-act="ok"]').textContent = opts.okText || 'Saqlash';
        input.value = defaultValue || '';
        let settled = false;
        const done = (val) => { if (settled) return; settled = true; overlay.remove(); document.removeEventListener('keydown', onKey); resolve(val); };
        const onKey = (e) => { if (e.key === 'Escape') done(null); else if (e.key === 'Enter') done(input.value); };
        overlay.addEventListener('click', (e) => {
            const act = e.target?.dataset?.act;
            if (act === 'ok') done(input.value);
            else if (act === 'cancel' || e.target === overlay) done(null);
        });
        document.addEventListener('keydown', onKey);
        document.body.appendChild(overlay);
        input.focus(); input.select();
    });
}
window.appPrompt = appPrompt;

const Auth = {
    async login(email, password) {
        try {
            const data = await API.post('/api/auth/login', { email, password });

            if (data.success && data.token) {
                localStorage.setItem('customerToken', data.token);
                localStorage.setItem('customerUser', JSON.stringify(data.user));
                sessionStorage.setItem('customerToken', data.token);
                sessionStorage.setItem('customerUser', JSON.stringify(data.user));
                localStorage.setItem('customerLastAuth', Date.now().toString());
                try { localStorage.setItem('cludeBrandCache', JSON.stringify({ brandName: data.user.brandName || data.user.brandname, logo: data.user.logo || null, avatar: data.user.avatar || null, fullName: data.user.fullName || data.user.fullname, schoolName: data.user.schoolName || data.user.schoolname })); } catch (e) {}

                localStorage.removeItem('redirectUrl');
                sessionStorage.removeItem('redirectUrl');

                // ⭐ O'CHIRILDI: login da theme ni serverdan olib yozish — theme faqat theme.js da
                // b73: local language wins; server fills only if absent
                if (data.user && data.user.language && !localStorage.getItem('admin-language')) {
                    localStorage.setItem('admin-language', data.user.language);
                }

                return { success: true, data };
            }

            if (data.action === 'contact_support') {
                const phone = data.phone || '+998 94 022 44 92';
                const message = data.message || 'Iltimos, yordam uchun raqamga qo\'ng\'iroq qiling.';
                const confirmCall = confirm(`${message}\n\n📞 Raqamga qo'ng'iroq qilmoqchimisiz? ${phone}`);
                if (confirmCall) {
                    window.location.href = `tel:${phone.replace(/\s/g, '')}`;
                }
                return { success: false, error: message, phone, action: 'contact_support' };
            }

            return { success: false, error: data.message || 'Login xatosi' };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    logout() {
        // Barcha saqlangan ma'lumotlarni o'chirish
        localStorage.removeItem('customerToken');
        localStorage.removeItem('customerUser');
        localStorage.removeItem('cludeBrandCache');
        localStorage.removeItem('customerLastAuth');
        localStorage.removeItem('authMessage');
        localStorage.removeItem('redirectUrl');
        // b73: keep language preference across logout
        
        sessionStorage.removeItem('customerToken');
        sessionStorage.removeItem('customerUser');
        sessionStorage.removeItem('customerLastAuth');
        sessionStorage.removeItem('redirectUrl');

        // Cookie'larni tozalash
        document.cookie.split(';').forEach(function(c) {
            document.cookie = c.replace(/^ +/, '').replace(/=.*/, '=;expires=' + new Date().toUTCString() + ';path=/');
        });

        // Keshni tozalash (agar brauzer qo'llasa)
        if ('caches' in window) {
            caches.keys().then(function(names) {
                for (let name of names) { caches.delete(name); }
            });
        }

        // Login sahifasiga yo'naltirish
        const basePath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
        window.location.replace(basePath + 'index.html');
    },

    isAuthenticated() {
        return !!localStorage.getItem('customerToken') || !!sessionStorage.getItem('customerToken');
    },

    getUser() {
        const user = localStorage.getItem('customerUser') || sessionStorage.getItem('customerUser');
        return user ? JSON.parse(user) : null;
    },

    getUserName() {
        const user = this.getUser();
        return user?.fullName || 'Admin';
    },

    getUserInitial() {
        const name = this.getUserName();
        if (name && name.length > 0) {
            const parts = name.split(/\s+/).filter(Boolean);
            if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
            return name[0].toUpperCase();
        }
        return 'A';
    },

    getToken() {
        return localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    },

    getLastAuthAge() {
        const last = localStorage.getItem('customerLastAuth');
        return last ? Date.now() - parseInt(last) : Infinity;
    },

    // Profil rasmi/logo endi yuklanganda belgilanadi: undan oldin boshlangan
    // sync eski qiymatni qaytarib yozib qo'ymasligi uchun (b133)
    markMediaChanged() {
        try { localStorage.setItem('cludeProfileMediaChangedAt', String(Date.now())); } catch (e) {}
    },
    mediaChangedAt() {
        try { return parseInt(localStorage.getItem('cludeProfileMediaChangedAt') || '0', 10) || 0; } catch (e) { return 0; }
    },

    async syncProfile() {
        const token = this.getToken();
        if (!token) return { valid: false, reason: 'no_token' };
        const syncStartedAt = Date.now();

        try {
            const data = await API.get('/api/auth/me');

            if (data.status === 0) return { valid: true, reason: null };
            if (!data.success) {
                if (data.status === 401 || data.status === 403) {
                    this.logout();
                    return { valid: false, reason: 'unauthorized' };
                }
                return { valid: true, reason: null };
            }

            const serverUser = data.user ? { ...data.user,
                fullName: data.user.fullName || data.user.fullname || '',
                // Markaz nomi har xil nom bilan kelishi mumkin — hammasi schoolName ga
                schoolName: data.user.schoolName || data.user.schoolname || data.user.school_name
                    || data.user.centerName || data.user.centername || data.user.center_name
                    || data.user.organizationName || data.user.companyName || '',
                brandName: (data.user.brandName || data.user.brandname) === 'Clude CRM' ? 'CludeCRM' : (data.user.brandName || data.user.brandname || 'CludeCRM') } : data.user;
            if (!serverUser) return { valid: false, reason: 'no_user' };

            const localUser = this.getUser();
            let changed = false;

            // Yuklash sync boshlangandan keyin bo'lgan bo'lsa (yoki oxirgi
            // 20 soniyada), serverdagi eski avatar/logo lokal yangisini
            // bosib ketmaydi — keyingi sync server qiymatini oladi.
            const mediaAt = this.mediaChangedAt();
            if (localUser && mediaAt && (mediaAt >= syncStartedAt || Date.now() - mediaAt < 20000)) {
                const lb = (v) => v ? String(v).split('?')[0] : null;
                if (lb(localUser.avatar) !== lb(serverUser.avatar)) serverUser.avatar = localUser.avatar;
                if (lb(localUser.logo) !== lb(serverUser.logo)) serverUser.logo = localUser.logo;
            }

            if (localUser) {
                if (localUser.email !== serverUser.email) changed = true;
                if (localUser.fullName !== serverUser.fullName) changed = true;
                if (localUser.phone !== serverUser.phone) changed = true;
                if (localUser.schoolName !== serverUser.schoolName) changed = true;
                if (localUser.status !== serverUser.status) changed = true;
                if (localUser.subscription?.status !== serverUser.subscription?.status) changed = true;
                // ⭐ O'CHIRILDI: theme taqqoslash — theme o'zgarishi profil yangilanishiga sabab bo'lmasligi kerak
                if (localUser.brandName !== serverUser.brandName) changed = true;
                
                const localLogoBase = localUser.logo ? localUser.logo.split('?')[0] : null;
                const serverLogoBase = serverUser.logo ? serverUser.logo.split('?')[0] : null;
                if (localLogoBase !== serverLogoBase) changed = true;

                const localAvatarBase = localUser.avatar ? String(localUser.avatar).split('?')[0] : null;
                const serverAvatarBase = serverUser.avatar ? String(serverUser.avatar).split('?')[0] : null;
                if (localAvatarBase !== serverAvatarBase) changed = true;
            }

            if (changed || !localUser) {
                const updatedUser = {
                    id: serverUser._id || serverUser.id,
                    fullName: serverUser.fullName,
                    email: serverUser.email,
                    phone: serverUser.phone || '',
                    role: serverUser.role,
                    status: serverUser.status,
                    subscription: serverUser.subscription,
                    schoolName: serverUser.schoolName || '',
                    language: localStorage.getItem('admin-language') || serverUser.language || 'uz',
                    // ⭐ O'CHIRILDI: theme: serverUser.theme || 'auto' — endi 'auto' hech qayerda yozilmaydi
                    brandName: serverUser.brandName || 'CludeCRM',
                    logo: serverUser.logo || null,
                    avatar: serverUser.avatar || null
                };

                if (localStorage.getItem('customerToken')) {
                    localStorage.setItem('customerUser', JSON.stringify(updatedUser));
                } else {
                    sessionStorage.setItem('customerUser', JSON.stringify(updatedUser));
                }
                localStorage.setItem('customerLastAuth', Date.now().toString());

                // ⭐ O'CHIRILDI: updatedUser.theme ni data-theme ga qo'llash — theme faqat theme.js da

                // b73: profile sync never overwrites the local language choice.
                // Server language is adopted only when no local choice exists.
                if (serverUser.language && typeof I18N !== 'undefined' && !localStorage.getItem('admin-language')) {
                    localStorage.setItem('admin-language', serverUser.language);
                    I18N.currentLanguage = serverUser.language;
                    I18N._cache = {};
                    I18N.updateUI();
                }

                document.dispatchEvent(new CustomEvent('profileUpdated', { detail: { user: updatedUser } }));
                this.updateUI(updatedUser);

                return { valid: true, reason: null, changed: true };
            }

            if (localStorage.getItem('customerToken')) {
                localStorage.setItem('customerUser', JSON.stringify(serverUser));
            } else {
                sessionStorage.setItem('customerUser', JSON.stringify(serverUser));
            }
            localStorage.setItem('customerLastAuth', Date.now().toString());

            if (serverUser.status === 'inactive' || serverUser.status === 'blocked') {
                this.logout();
                return { valid: false, reason: 'inactive' };
            }

            if (serverUser.subscription?.status === 'expired' || serverUser.subscription?.status === 'inactive') {
                this.logout();
                return { valid: false, reason: 'expired' };
            }

            return { valid: true, reason: null };
        } catch (error) {
            return { valid: true, reason: null };
        }
    },

    updateUI(user) {
        if (!user) return;
        try { localStorage.setItem('cludeBrandCache', JSON.stringify({
            brandName: user.brandName || user.brandname, logo: user.logo || null,
            avatar: user.avatar || null, fullName: user.fullName || user.fullname,
            schoolName: user.schoolName || user.schoolname })); } catch (e) {}

        const nameEl = document.getElementById('userName');
        if (nameEl) nameEl.textContent = user.fullName || 'Admin';

        const name = user.fullName || 'Admin';
        let initials = 'A';
        if (name && name.length > 0) {
            const parts = name.split(/\s+/).filter(Boolean);
            initials = parts.length >= 2
                ? (parts[0][0] + parts[1][0]).toUpperCase()
                : name[0].toUpperCase();
        }
        const initialEl = document.getElementById('userInitial');
        if (initialEl) initialEl.textContent = initials;

        // Profil rasmi: barcha sahifalar headeridagi .user-avatar ichida.
        // Harflar span'i DOM da qoladi (yashirin) — boshqa sahifa JS lari
        // #userInitial ga yozishda davom etaveradi, xato chiqmaydi.
        const avatarUrl = user.avatar || null;
        document.querySelectorAll('.user-avatar').forEach(el => {
            el.style.overflow = 'hidden';
            const span = el.querySelector('#userInitial') || el.querySelector('span');
            const media = el.querySelector('img[data-avatar-src], video[data-avatar-src]');
            if (!avatarUrl) {
                if (media) media.remove();
                if (span) { span.style.display = ''; span.textContent = initials; }
                return;
            }
            const base = String(avatarUrl); // full URL: same path + new ?v= must refresh realtime
            if (media && media.getAttribute('data-avatar-src') === base) {
                if (span) span.style.display = 'none';
                return;
            }
            if (media) media.remove();
            const isVideo = /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(avatarUrl);
            const node = document.createElement(isVideo ? 'video' : 'img');
            node.setAttribute('data-avatar-src', base);
            node.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;';
            if (isVideo) {
                node.autoplay = true; node.loop = true; node.muted = true;
                node.setAttribute('muted', ''); node.setAttribute('playsinline', '');
            } else {
                node.alt = name;
            }
            node.addEventListener('error', () => {
                node.remove();
                if (span) { span.style.display = ''; span.textContent = initials; }
            });
            node.src = avatarUrl;
            if (span) span.style.display = 'none';
            el.appendChild(node);
        });

        const schoolEl = document.getElementById('schoolName');
        if (schoolEl) {
            schoolEl.textContent = user.schoolName || "Nurli Ta'lim Markazi";
        }

        this.updateSidebarBrand(user);
    },

    _setupLogoLoop(el) {
        const video = el.querySelector('video');
        if (video) {
            video.loop = true;
            video.muted = true;
            video.setAttribute('loop', '');
            video.setAttribute('muted', '');
            video.setAttribute('playsinline', '');
            
            if (!video._loopBound) {
                video._loopBound = true;
                video.addEventListener('timeupdate', () => {
                    if (video.duration > 0 && video.currentTime >= video.duration - 0.1) {
                        video.currentTime = 0;
                        video.play().catch(()=>{});
                    }
                });
                video.addEventListener('ended', () => {
                    video.currentTime = 0;
                    video.play().catch(()=>{});
                });
                video.play().catch(()=>{});
            }
        }

        const img = el.querySelector('img');
        // Faqat GIF qayta yuklanadi, oddiy rasm har 2.5 sekundda miltillamaydi
        if (img && /\.gif(\?|#|$)/i.test(img.getAttribute('data-gif-src') || img.src)) {
            if (!img._loopBound) {
                img._loopBound = true;
                let baseSrc = img.getAttribute('data-gif-src') || img.src;
                baseSrc = baseSrc.split('#')[0].split('?')[0];
                img.setAttribute('data-gif-src', baseSrc);
                
                setInterval(() => {
                    if (!document.body.contains(img)) return;
                    const preload = new Image();
                    preload.onload = function() { 
                        if (document.body.contains(img)) img.src = preload.src; 
                    };
                    preload.src = baseSrc + '?t=' + Date.now();
                }, 2500);
            }
        }
    },

    // Standart logo (toj). Ranglari dashboard.html dagi CSS orqali theme ga moslashadi
    _showDefaultLogo(el) {
        el.classList.remove('has-logo');
        el.innerHTML = '<i class="fas fa-crown"></i>';
        ['background', 'border', 'border-radius', 'padding', 'overflow'].forEach(p => el.style.removeProperty(p));
    },

    updateSidebarBrand(user) {
        if (!user) return;

        const brandName = (user.brandName === 'Clude CRM' ? 'CludeCRM' : user.brandName) || 'CludeCRM';
        const logoUrl = user.logo;
        const pref = localStorage.getItem('logoBgPreference') || 'transparent';

        document.querySelectorAll('.brand-name').forEach(el => {
            el.textContent = brandName;
        });

        document.querySelectorAll('.brand-icon').forEach(el => {
            // Logo o'lchamini majburan 44x44 qilish
            el.style.setProperty('width', '44px', 'important');
            el.style.setProperty('height', '44px', 'important');
            el.style.setProperty('display', 'flex', 'important');
            el.style.setProperty('align-items', 'center', 'important');
            el.style.setProperty('justify-content', 'center', 'important');

            if (!logoUrl) {
                this._showDefaultLogo(el);
                return;
            }

            const isVideo = /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(logoUrl);
            const currentMedia = el.querySelector('video, img');
            const currentSrc = currentMedia
                ? (currentMedia.getAttribute('data-logo-src') || '')
                : '';
            const baseLogoUrl = logoUrl; // full URL incl cache-buster

            if (currentSrc !== baseLogoUrl) {
                const media = document.createElement(isVideo ? 'video' : 'img');
                media.setAttribute('data-logo-src', baseLogoUrl);
                media.style.cssText = 'width:100%;height:100%;object-fit:contain;object-position:center;transform:none;background:transparent;border-radius:7px;display:block;';
                if (isVideo) {
                    media.autoplay = true;
                    media.preload = 'auto';
                } else {
                    media.alt = brandName;
                }
                // Logo yuklanmasa, bo'sh quti o'rniga standart toj chiqadi
                media.addEventListener('error', () => {
                    if (el.contains(media)) this._showDefaultLogo(el);
                });
                media.src = logoUrl;
                el.replaceChildren(media);
            }

            el.classList.add('has-logo');
            this._setupLogoLoop(el);

            el.style.setProperty('border', '1px solid var(--border-color)', 'important');
            el.style.setProperty('border-radius', '8px', 'important');
            el.style.setProperty('overflow', 'hidden', 'important');

            if (pref === 'white') {
                el.style.setProperty('background', '#ffffff', 'important');
                el.style.setProperty('padding', '2px', 'important');
            } else {
                el.style.setProperty('background', 'transparent', 'important');
                el.style.setProperty('padding', '0', 'important');
            }
        });

        document.querySelectorAll('.brand-version').forEach(el => { el.remove(); });
    },

    startRealtimeSync() {
        if (this._syncInterval) clearInterval(this._syncInterval);
        const tick = async () => {
            if (document.hidden || this._syncing) return;
            const token = this.getToken();
            if (!token) return;
            this._syncing = true;
            try { await this.syncProfile(); } finally { this._syncing = false; }
        };
        this._syncInterval = setInterval(tick, 5000);
        if (!this._syncFocusBound) {
            this._syncFocusBound = true;
            document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
            window.addEventListener('focus', tick);
        }
    },

    stopRealtimeSync() {
        if (this._syncInterval) {
            clearInterval(this._syncInterval);
            this._syncInterval = null;
        }
    },

    async checkAuth() {
        const token = this.getToken();
        if (!token) return { valid: false, reason: 'no_token' };

        const CACHE = 5 * 60 * 1000;
        if (this.getLastAuthAge() < CACHE) {
            return { valid: true, reason: null };
        }

        const result = await this.syncProfile();
        return result;
    }
};

// ============================================================
// SAHIFA YUKLANGANDA
// ============================================================
window.addEventListener('storage', (e) => {
    if (e.key === 'cludeBrandCache' || e.key === 'customerUser' || e.key === 'cludeProfileAvatarChanged') {
        const u = Auth.getUser(); if (u) Auth.updateUI(u);
    }
});
document.addEventListener('DOMContentLoaded', async () => {
    // ⭐ CHIQISH TUGMASINI GLOBAL ULASH
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        // Eski hodisalarni tozalash uchun tugmani klonlaymiz
        const newLogoutBtn = logoutBtn.cloneNode(true);
        logoutBtn.parentNode.replaceChild(newLogoutBtn, logoutBtn);
        
        newLogoutBtn.addEventListener('click', async function(e) {
            e.preventDefault();
            e.stopPropagation();
            if (await appConfirm('Haqiqatan ham tizimdan chiqmoqchimisiz?')) {
                Auth.logout();
            }
        });
    }

    const path = window.location.pathname;
    const isLoginPage = path.includes('index.html') || path === '/' || path.endsWith('/');

    if (isLoginPage) return;

    if (!Auth.isAuthenticated()) {
        const basePath = path.substring(0, path.lastIndexOf('/') + 1);
        window.location.replace(basePath + 'index.html');
        return;
    }

    const localUser = Auth.getUser();
    if (localUser) Auth.updateUI(localUser);

    Auth.startRealtimeSync();

    const result = await Auth.checkAuth();

    if (!result || result.valid !== true) {
        const reason = result?.reason || 'unauthorized';
        if (reason !== 'no_token') {
            const basePath = path.substring(0, path.lastIndexOf('/') + 1);
            window.location.replace(basePath + 'index.html');
        }
        return;
    }

    const user = Auth.getUser();
    if (user) Auth.updateUI(user);

    if (path.includes('teacher-profile.html')) {
        const params = new URLSearchParams(window.location.search);
        if (!params.get('id')) {
            window.location.replace('teachers.html');
        }
    }
});

window.addEventListener('beforeunload', function() {
    Auth.stopRealtimeSync();
});

console.log('✅ auth.js yuklandi (Global Logout tuzatildi)');
