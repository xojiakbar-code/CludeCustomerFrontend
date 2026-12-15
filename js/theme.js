// ============================================================
// THEME - ADMIN-CUSTOMER (UNIVERSAL VA TO'LIQ)
// ⭐ Faqat 2 ta rejim: dark / light — auto YO'Q
// ⭐ Sahifa ochilishdayoq qo'llanadi — miltillash YO'Q
// ============================================================

const Theme = {
    // ❗ KEY bir xil bo'lsin: 'theme'
    currentTheme: (function () {
        try {
            return localStorage.getItem('theme') || 'dark';
        } catch (e) {
            return 'dark';
        }
    })(),

    // ============================================================
    // THEME QO'LLASH
    // ============================================================
    applyTheme(theme) {
        // 'auto' kelib qolsa ham dark ga tushiramiz — o'z-o'zidan o'zgarmasin
        if (theme !== 'dark' && theme !== 'light') theme = 'dark';
        this.currentTheme = theme;
        try {
            localStorage.setItem('theme', theme);
        } catch (e) {}
        document.documentElement.setAttribute('data-theme', theme);
        document.documentElement.style.colorScheme = theme;

        this.updateToggleIcons();
        this.updateThemeOptionButtons();
        // ❗ Serverga yubormaymiz — server eski theme ni qaytarib ezmasin
        // this.updateServerTheme(theme);
    },

    // ============================================================
    // TUGMALARDAGI OY/QUYOSH IKONKALARINI YANGILASH
    // ============================================================
    updateToggleIcons() {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

        const toggleBtns = document.querySelectorAll(
            '#themeToggle, #themeToggleBtn, #themeToggleHeader, .theme-toggle-btn, .theme-toggle-header, .theme-toggle'
        );

        toggleBtns.forEach(btn => {
            const moons = btn.querySelectorAll('.moon, .moon-icon, .fa-moon');
            const suns = btn.querySelectorAll('.sun, .sun-icon, .fa-sun');

            moons.forEach(moon => moon.style.setProperty('display', isDark ? 'none' : 'block', 'important'));
            suns.forEach(sun => sun.style.setProperty('display', isDark ? 'block' : 'none', 'important'));
        });
    },

    // ============================================================
    // SOZLAMALAR SAHIFASIDAGI THEME TANLASH TUGMALARI
    // ============================================================
    updateThemeOptionButtons() {
        document.querySelectorAll('.theme-option').forEach(button => {
            const themeVal = button.dataset.themeValue || button.dataset.theme;
            if (themeVal) {
                // Sozlamalarda faqat dark / light qolsin, auto ni active qilmaymiz
                if (themeVal === 'auto') {
                    button.classList.remove('active');
                    return;
                }
                button.classList.toggle('active', themeVal === this.currentTheme);
            }
        });
    },

    // ============================================================
    // TUGMA BOSILGANDA O'ZGARTIRISH (DARK / LIGHT)
    // ============================================================
    toggle() {
        const current = document.documentElement.getAttribute('data-theme') || this.currentTheme;
        const newTheme = current === 'dark' ? 'light' : 'dark';
        this.applyTheme(newTheme);
    },

    // ============================================================
    // SIDEBAR (Mobil menyu)
    // ============================================================
    initSidebar() {
        const menuToggle = document.getElementById('menuToggle');
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');

        if (!menuToggle || !sidebar) return;

        const newToggle = menuToggle.cloneNode(true);
        menuToggle.parentNode.replaceChild(newToggle, menuToggle);

        newToggle.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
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
            newOverlay.addEventListener('click', function() {
                sidebar.classList.remove('open');
                this.classList.remove('show');
            });
        }

        document.addEventListener('click', function(e) {
            if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
                sidebar.classList.remove('open');
                if (overlay) overlay.classList.remove('show');
            }
        });

        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
                if (overlay) overlay.classList.remove('show');
            }
        });

        window.addEventListener('resize', function() {
            if (window.innerWidth > 768 && sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
                if (overlay) overlay.classList.remove('show');
            }
        });
    },

    bindButtons() {
        const toggleBtns = document.querySelectorAll(
            '#themeToggle, #themeToggleBtn, #themeToggleHeader, .theme-toggle-btn, .theme-toggle-header, .theme-toggle'
        );

        toggleBtns.forEach(btn => {
            if (btn.dataset.themeBound) return;
            const newBtn = btn.cloneNode(true);
            newBtn.dataset.themeBound = '1';
            btn.parentNode.replaceChild(newBtn, btn);

            newBtn.addEventListener('click', (e) => {
                e.preventDefault();
                Theme.toggle();
            });
        });

        document.querySelectorAll('.theme-option').forEach(button => {
            button.addEventListener('click', () => {
                const themeVal = button.dataset.themeValue || button.dataset.theme;
                if (!themeVal) return;
                // 'auto' bosilsa ham dark qilamiz
                if (themeVal === 'auto') {
                    Theme.applyTheme('dark');
                    return;
                }
                Theme.applyTheme(themeVal);
            });
        });
    }
};

// ============================================================
// SAHIFA YUKLANGANDA ISHGA TUSHISH
// ============================================================
// ❗ DOMContentLoaded ni kutmaymiz — darhol qo'llaymiz
window.Theme = Theme;
Theme.applyTheme(Theme.currentTheme);

document.addEventListener('DOMContentLoaded', () => {
    Theme.bindButtons();
    Theme.initSidebar();
    Theme.applyTheme(Theme.currentTheme);
});

// Boshqa tab da o'zgarsa, bu tab ham o'zgarsin
window.addEventListener('storage', (e) => {
    if (e.key === 'theme' && (e.newValue === 'dark' || e.newValue === 'light')) {
        Theme.applyTheme(e.newValue);
    }
});

// ❗ O'CHIRILDI: matchMedia change listener
// Telefon / kompyuter theme o'zgarganda sayt endi o'zgarmaydi.

console.log('✅ theme.js yuklandi (Fixed: no auto, no server override)');
