// ============================================================
// THEME ANIMATSIYASI (Telegram uslubidagi "circular reveal")
// Yangi theme tugmadan boshlanib, ekranning narigi chetigacha yoyiladi.
// theme.js dan KEYIN ulanadi. Theme ni o'zi almashtirmaydi,
// buni avvalgidek theme.js bajaradi.
// ============================================================
(function () {
    const DURATION = 650; // millisekund
    const BUTTONS = '.theme-toggle, .theme-toggle-btn, #themeToggleHeader, #themeToggleBtn';
    const root = document.documentElement;

    let running = false;   // animatsiya ketyaptimi
    let passClick = false; // theme.js ga o'tkaziladigan klik

    const style = document.createElement('style');
    style.textContent = `
        ::view-transition-old(root),
        ::view-transition-new(root) {
            animation: none;
            mix-blend-mode: normal;
        }
        html.theme-switching *,
        html.theme-switching *::before,
        html.theme-switching *::after {
            transition: none !important;
        }
    `;
    document.head.appendChild(style);

    // theme.js data-theme ni o'zgartirishini kutamiz
    function toggleTheme(button) {
        return new Promise(resolve => {
            const done = () => { observer.disconnect(); clearTimeout(timer); resolve(); };
            const observer = new MutationObserver(done);
            observer.observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] });
            const timer = setTimeout(done, 500);

            passClick = true;
            try { button.click(); } finally { passClick = false; }
        });
    }

    window.addEventListener('click', function (e) {
        const button = e.target.closest && e.target.closest(BUTTONS);
        if (!button || passClick) return;

        // Eski brauzer yoki "animatsiyani kamaytirish" yoqilgan: oddiy almashish
        if (!document.startViewTransition ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        e.preventDefault();
        e.stopImmediatePropagation();
        if (running) return;
        running = true;

        const rect = button.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        // Eng uzoq burchakkacha bo'lgan masofa
        const radius = Math.hypot(
            Math.max(x, window.innerWidth - x),
            Math.max(y, window.innerHeight - y)
        );

        root.classList.add('theme-switching');
        const transition = document.startViewTransition(() => toggleTheme(button));

        transition.ready.then(() => {
            root.animate(
                { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
                { duration: DURATION, easing: 'ease-in-out', fill: 'both', pseudoElement: '::view-transition-new(root)' }
            );
        }).catch(() => {});

        transition.finished.finally(() => {
            root.classList.remove('theme-switching');
            running = false;
        });
    }, true);
})();
