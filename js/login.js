// ============================================================
// LOGIN - TIZIMGA KIRISH (ABORT ERROR TUZATILGAN)
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const btn = document.getElementById('loginBtn');
    const errorDiv = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorText');
    const passwordToggle = document.getElementById('passwordToggle');

    // ⭐ Agar allaqachon tizimda bo'lsa, dashboardga o'tish
    if (Auth.isAuthenticated()) {
        window.location.href = 'dashboard.html';
        return;
    }

    // ⭐ Password toggle
    if (passwordToggle && passwordInput) {
        passwordToggle.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const type = passwordInput.type === 'password' ? 'text' : 'password';
            passwordInput.type = type;
            const icon = this.querySelector('i');
            if (icon) {
                icon.className = type === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
            }
        });
    }

    // ⭐ b86: Kirish tugmasi eski oq/qora glossy holatida qoladi.
    // Rangli holat faqat email maydonida: to'g'ri format yashil, xato format qizil.
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    function isValidEmail(value) {
        return emailPattern.test(value.trim());
    }
    function updateEmailValidation() {
        const value = emailInput.value.trim();
        emailInput.classList.remove('success', 'error');
        emailInput.removeAttribute('aria-invalid');
        if (value.length > 0) {
            const valid = isValidEmail(value);
            emailInput.classList.add(valid ? 'success' : 'error');
            emailInput.setAttribute('aria-invalid', valid ? 'false' : 'true');
        }
    }
    ['input', 'change', 'blur', 'animationstart'].forEach(eventName => {
        emailInput.addEventListener(eventName, updateEmailValidation);
    });
    updateEmailValidation();
    // Brauzer avtoto'ldirishi (autofill) input hodisasini bermasligi mumkin
    [100, 500, 1000, 2000].forEach(ms => setTimeout(updateEmailValidation, ms));

    // Parol maydoni neytral qoladi; eski success/error klasslari bo'lsa tozalanadi.
    passwordInput.classList.remove('success', 'error');

    let blockTimer = null, blockLeft = 0;
    const BLOCK_TPL = {
        uz: "{attempts} ta xato urinish! IP va qurilma {minutes} daqiqaga bloklandi. {minutes} daqiqadan keyin qayta urining.",
        ru: "{attempts} неверные попытки! IP и устройство заблокированы на {minutes} мин. Попробуйте через {minutes} мин.",
        en: "{attempts} failed attempts! IP and device blocked for {minutes} minutes. Try again in {minutes} minutes."
    };
    function startBlockCountdown(sec, tpl, attempts) {
        blockLeft = sec; btn.disabled = true;
        clearInterval(blockTimer);
        const lang = (localStorage.getItem('admin-language') || 'uz').slice(0, 2);
        const base = (tpl && tpl.includes('{minutes}')) ? tpl : (BLOCK_TPL[lang] || BLOCK_TPL.uz);
        const att = attempts || 3;
        const tick = () => {
            const mm = String(Math.floor(blockLeft / 60)).padStart(2, '0'), ss = String(blockLeft % 60).padStart(2, '0');
            errorText.textContent = base.replace(/\{attempts\}/g, att).replace(/\{minutes\}/g, Math.max(1, Math.ceil(blockLeft / 60))) + ' (' + mm + ':' + ss + ')';
            errorDiv.classList.add('show');
            if (blockLeft-- <= 0) { clearInterval(blockTimer); btn.disabled = false; errorDiv.classList.remove('show'); }
        };
        tick(); blockTimer = setInterval(tick, 1000);
    }

    // ⭐ Form submit
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = emailInput.value.trim();
        const password = passwordInput.value;

        // ⭐ Validatsiya: email yashil/qizil, parol maydoni neytral
        updateEmailValidation();
        passwordInput.classList.remove('success', 'error');
        const isValid = isValidEmail(email) && password.length >= 6;

        if (!isValid) {
            errorText.textContent = I18N.t('all_fields_required');
            errorDiv.classList.add('show');
            return;
        }

        // ⭐ Button loading holati (faqat yuklanayotganda disabled)
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ' + I18N.t('loading');
        errorDiv.classList.remove('show');

        // ⭐ AbortController - timeout uchun
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
            console.log('⏱️ Login timeout, abort qilinmoqda...');
            controller.abort();
        }, 30000);

        try {
            console.log('📡 Login so\'rovi yuborilmoqda...');
            
            const response = await fetch(API.baseURL + '/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password, deviceId: (localStorage.getItem('cludeDeviceId') || (() => { const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random()); localStorage.setItem('cludeDeviceId', id); return id; })()), lang: localStorage.getItem('admin-language') || 'uz' }),
                signal: controller.signal
            });
            
            // ⭐ Timeoutni tozalash
            clearTimeout(timeoutId);
            
            const result = await response.json();
            console.log('📥 Login javobi:', result);
            
            // ⭐ MUVAFFAQIYATLI LOGIN
            if (result.success && result.token) {
                // Token va user ma'lumotlarini saqlash
                localStorage.setItem('customerToken', result.token);
                localStorage.setItem('customerUser', JSON.stringify(result.user));
                sessionStorage.setItem('customerToken', result.token);
                sessionStorage.setItem('customerUser', JSON.stringify(result.user));
                localStorage.setItem('customerLastAuth', Date.now().toString());
                
                // ⭐ ESKI REDIRECT URL LARNI TOZALASH
                localStorage.removeItem('redirectUrl');
                sessionStorage.removeItem('redirectUrl');
                
                // ⭐ THEME VA TILNI QO'LLASH
                if (result.user && result.user.theme) {
                    document.documentElement.setAttribute('data-theme', result.user.theme);
                    localStorage.setItem('theme', result.user.theme);
                }
                // b73: local language wins; server fills only if absent
                if (result.user && result.user.language && !localStorage.getItem('admin-language')) {
                    localStorage.setItem('admin-language', result.user.language);
                    if (typeof I18N !== 'undefined') {
                        I18N.currentLanguage = result.user.language;
                        I18N.updateUI();
                    }
                }
                
                btn.innerHTML = '<i class="fas fa-check"></i> ' + I18N.t('success');
                
                // ⭐ FAQAT DASHBOARDGA YO'NALTIRISH
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 500);
                
            } else {
                // ⭐ BLOKLANGAN YOKI OBUNA TUGAGAN USER
                if (result.action === 'contact_support') {
                    const phone = result.phone || '+998 94 022 44 92';
                    const message = result.message || 'Iltimos, yordam uchun raqamga qo\'ng\'iroq qiling.';
                    
                    const confirmCall = confirm(
                        message + '\n\n📞 Raqamga qo\'ng\'iroq qilmoqchimisiz? ' + phone
                    );
                    
                    if (confirmCall) {
                        window.location.href = 'tel:' + phone.replace(/\s/g, '');
                    }
                    
                    errorText.textContent = message;
                    errorDiv.classList.add('show');
                } else {
                    errorText.textContent = result.message || I18N.t('error');
                    errorDiv.classList.add('show');
                    if (result.blocked && result.retryAfterSeconds) startBlockCountdown(result.retryAfterSeconds, result.messageTemplate, result.attempts);
                }
                
                btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> ' + I18N.t('login_btn');
                if (!result.blocked) btn.disabled = false;
            }
            
        } catch (error) {
            // ⭐ Timeoutni tozalash
            clearTimeout(timeoutId);
            
            console.error('❌ Login xatosi:', error);
            
            // ⭐ AbortError - timeout sababli bo'lsa
            if (error.name === 'AbortError') {
                errorText.textContent = 'Server javob bermadi. Iltimos, qayta urinib ko\'ring.';
                errorDiv.classList.add('show');
            } else {
                errorText.textContent = error.message || I18N.t('network_error');
                errorDiv.classList.add('show');
            }
            
            btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> ' + I18N.t('login_btn');
            btn.disabled = false;
        }
    });

    // ⭐ Enter tugmasi bilan submit
    passwordInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            form.requestSubmit();
        }
    });

    // ⭐ Input o'zgarganda xatolik xabarini yashirish
    [emailInput, passwordInput].forEach(inp => {
        inp.addEventListener('input', () => {
            errorText.textContent = '';
            errorDiv.classList.remove('show');
        });
        inp.addEventListener('focus', () => {
            errorText.textContent = '';
            errorDiv.classList.remove('show');
        });
    });
});

console.log('✅ login.js yuklandi (Abort error tuzatilgan)');
