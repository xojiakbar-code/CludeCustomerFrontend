// Qoldirilgan darslar ogohlantirishi — profil sahifasi banneri.
// Qoida: joriy oyda 2+ sababsiz yoki 4+ sababli qoldirsa chiqadi,
// telefon raqami qo'ng'iroq havolasi (tel:) bilan ko'rsatiladi.
(function () {
    function esc(s) {
        return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    async function init() {
        const path = window.location.pathname;
        const type = path.includes('student-profile') ? 'student'
            : path.includes('teacher-profile') ? 'teacher'
            : path.includes('staff-profile') ? 'staff' : null;
        if (!type) return;
        const id = new URLSearchParams(window.location.search).get('id');
        if (!id || typeof API === 'undefined') return;
        try {
            const res = await API.get('/api/attendances/absence-warnings', { personType: type, personId: id }, false);
            const w = res && res.warning;
            if (!w || !w.warn) return;
            if (document.getElementById('absenceWarningBanner')) return;
            const banner = document.createElement('div');
            banner.id = 'absenceWarningBanner';
            banner.style.cssText = 'margin:16px;padding:14px 18px;border-radius:12px;border:1px solid rgba(255,149,0,.55);background:rgba(255,149,0,.12);color:var(--text-primary,#111);display:flex;gap:12px;align-items:center;flex-wrap:wrap;';
            const phoneHtml = w.phone
                ? `<a href="tel:${esc(String(w.phone).replace(/[^+\d]/g, ''))}" style="font-weight:800;color:inherit;text-decoration:underline;">📞 ${esc(w.phone)}</a>`
                : '<span>Telefon raqami kiritilmagan</span>';
            banner.innerHTML = `<span style="font-size:1.3rem;">⚠️</span>
                <div style="flex:1;min-width:220px;">
                    <b>Qoldirilgan darslar ko'p!</b>
                    <div style="font-size:.88rem;opacity:.9;">Shu oyda: <b>${w.unexcused}</b> marta sababsiz, <b>${w.excused}</b> marta sababli qoldirgan. Qo'ng'iroq qilib sababini aniqlang: ${phoneHtml}</div>
                </div>`;
            const main = document.querySelector('.main-content') || document.querySelector('main') || document.body;
            main.insertBefore(banner, main.firstChild);
        } catch (e) { /* banner chiqmasa sahifa buzilmaydi */ }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
