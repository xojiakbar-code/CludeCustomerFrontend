// ============================================================
// ALL - BARCHASI (bo'sh sahifa qobig'i)
// ⭐ O'rta qism to'liq tozalangan: faqat sidebar + headbar qoldi.
//    Bu yerda faqat auth tekshiruvi, foydalanuvchi nomi va
//    chiqish tugmasi ishlaydi. Theme tugmasini theme.js bog'laydi.
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    const user = (typeof Auth !== 'undefined' && Auth.getUser) ? Auth.getUser() : null;
    if (user) {
        const nameEl = document.getElementById('userName');
        const initialEl = document.getElementById('userInitial');
        if (nameEl) nameEl.textContent = user.fullName || 'Admin';
        if (initialEl && Auth.getUserInitial) initialEl.textContent = Auth.getUserInitial();
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => Auth.logout());
    }

    if (typeof I18N !== 'undefined' && I18N.updateUI) {
        I18N.updateUI();
    }
});

console.log('✅ all.js yuklandi (bo\'sh qobiq)');
