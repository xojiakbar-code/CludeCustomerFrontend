// ============================================================
// AUTH - ADMIN-CUSTOMER
// ⭐ TUZATILDI: Barcha sahifalarda "Chiqish" tugmasi avtomatik ishlaydi.
// ⭐ TUZATILDI: auth.js endi THEME ga umuman tegmaydi — theme ni faqat theme.js boshqaradi.
// ============================================================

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

                localStorage.removeItem('redirectUrl');
                sessionStorage.removeItem('redirectUrl');

                // ⭐ O'CHIRILDI: login da theme ni serverdan olib yozish — theme faqat theme.js da
                if (data.user && data.user.language) {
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
        localStorage.removeItem('customerLastAuth');
        localStorage.removeItem('authMessage');
        localStorage.removeItem('redirectUrl');
        localStorage.removeItem('admin-language');
        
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

    async syncProfile() {
        const token = this.getToken();
        if (!token) return { valid: false, reason: 'no_token' };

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

            const serverUser = data.user;
            if (!serverUser) return { valid: false, reason: 'no_user' };

            const localUser = this.getUser();
            let changed = false;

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
                    language: serverUser.language || 'uz',
                    // ⭐ O'CHIRILDI: theme: serverUser.theme || 'auto' — endi 'auto' hech qayerda yozilmaydi
                    brandName: serverUser.brandName || 'Admin Customer',
                    logo: serverUser.logo || null
                };

                if (localStorage.getItem('customerToken')) {
                    localStorage.setItem('customerUser', JSON.stringify(updatedUser));
                } else {
                    sessionStorage.setItem('customerUser', JSON.stringify(updatedUser));
                }
                localStorage.setItem('customerLastAuth', Date.now().toString());

                // ⭐ O'CHIRILDI: updatedUser.theme ni data-theme ga qo'llash — theme faqat theme.js da

                if (updatedUser.language && typeof I18N !== 'undefined') {
                    localStorage.setItem('admin-language', updatedUser.language);
                    I18N.currentLanguage = updatedUser.language;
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

        const nameEl = document.getElementById('userName');
        if (nameEl) nameEl.textContent = user.fullName || 'Admin';

        const initialEl = document.getElementById('userInitial');
        if (initialEl) {
            const name = user.fullName || 'Admin';
            if (name && name.length > 0) {
                const parts = name.split(/\s+/).filter(Boolean);
                if (parts.length >= 2) {
                    initialEl.textContent = (parts[0][0] + parts[1][0]).toUpperCase();
                } else {
                    initialEl.textContent = name[0].toUpperCase();
                }
            }
        }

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
        ['background', 'border', 'padding', 'overflow'].forEach(p => el.style.removeProperty(p));
    },

    updateSidebarBrand(user) {
        if (!user) return;

        const brandName = user.brandName || 'Admin Customer';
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

            const isVideo = /\.(mp4|webm)(\?|#|$)/i.test(logoUrl);
            const currentMedia = el.querySelector('video, img');
            const currentSrc = currentMedia
                ? (currentMedia.getAttribute('data-logo-src') || '')
                : '';
            const baseLogoUrl = logoUrl.split('?')[0];

            if (currentSrc !== baseLogoUrl) {
                const media = document.createElement(isVideo ? 'video' : 'img');
                media.setAttribute('data-logo-src', baseLogoUrl);
                media.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:8px;display:block;';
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

            el.style.setProperty('border', 'none', 'important');
            el.style.setProperty('overflow', 'hidden', 'important');

            if (pref === 'white') {
                el.style.setProperty('background', '#ffffff', 'important');
                el.style.setProperty('padding', '2px', 'important');
            } else {
                el.style.setProperty('background', 'transparent', 'important');
                el.style.setProperty('padding', '0', 'important');
            }
        });

        document.querySelectorAll('.brand-version').forEach(el => {
            el.style.display = 'none';
        });
    },

    startRealtimeSync() {
        if (this._syncInterval) clearInterval(this._syncInterval);
        this._syncInterval = setInterval(async () => {
            const token = this.getToken();
            if (!token) return;
            const result = await this.syncProfile();
            if (result && result.changed) {}
        }, 30000);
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
document.addEventListener('DOMContentLoaded', async () => {
    // ⭐ CHIQISH TUGMASINI GLOBAL ULASH
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        // Eski hodisalarni tozalash uchun tugmani klonlaymiz
        const newLogoutBtn = logoutBtn.cloneNode(true);
        logoutBtn.parentNode.replaceChild(newLogoutBtn, logoutBtn);
        
        newLogoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            if (confirm('Haqiqatan ham tizimdan chiqmoqchimisiz?')) {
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
