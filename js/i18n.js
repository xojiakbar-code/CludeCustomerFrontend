// ============================================================
// I18N - TIL (UZ, RU, EN) - TO'LIQ
// ============================================================

const I18N = {
    currentLanguage: (['uz','ru','en'].includes(localStorage.getItem('admin-language')) ? localStorage.getItem('admin-language') : 'uz'),
    _cache: {},
    _isUpdating: false,

    languages: {
        uz: {
            name: "O'zbek",
            flagSvg: `<svg width="24" height="16" viewBox="0 0 24 16" xmlns="http://www.w3.org/2000/svg">
  <rect width="24" height="5.33" fill="#0099B5"/>
  <rect y="5.33" width="24" height="5.34" fill="#ffffff"/>
  <rect y="10.67" width="24" height="5.33" fill="#1EB53A"/>
  <rect y="4.93" width="24" height="0.8" fill="#CE1126"/>
  <rect y="10.27" width="24" height="0.8" fill="#CE1126"/>
  <circle cx="4.5" cy="2.67" r="2" fill="#ffffff"/>
  <circle cx="5.3" cy="2.67" r="1.7" fill="#0099B5"/>
  <circle cx="8"   cy="1.2" r="0.4" fill="#ffffff"/>
  <circle cx="9.2" cy="1.8" r="0.4" fill="#ffffff"/>
  <circle cx="9.6" cy="3"   r="0.4" fill="#ffffff"/>
  <circle cx="9"   cy="4.1" r="0.4" fill="#ffffff"/>
  <circle cx="7.8" cy="4.5" r="0.4" fill="#ffffff"/>
  <circle cx="6.9" cy="3.8" r="0.4" fill="#ffffff"/>
  <circle cx="7.1" cy="2.5" r="0.4" fill="#ffffff"/>
  <circle cx="8.2" cy="2"   r="0.4" fill="#ffffff"/>
  <circle cx="8.8" cy="2.8" r="0.4" fill="#ffffff"/>
  <circle cx="8.4" cy="3.8" r="0.4" fill="#ffffff"/>
  <circle cx="7.4" cy="4.1" r="0.4" fill="#ffffff"/>
  <circle cx="7"   cy="3.1" r="0.4" fill="#ffffff"/>
</svg>`,
            translations: {
                login: "Tizimga kiring",
                email: "Email",
                password: "Parol",
                login_btn: "Kirish",
                email_placeholder: "customer@example.com",
                password_placeholder: "••••••••",
                copyright: "© 2026 CludeCRM",
                version: "",
                loading: "Yuklanmoqda...",
                success: "Muvaffaqiyatli!",
                error: "Xatolik yuz berdi!",
                network_error: "Tarmoq xatosi! Qayta urinib ko'ring.",
                all_fields_required: "Barcha maydonlarni to'ldiring!",
                save: "Saqlash",
                cancel: "Bekor qilish",
                back: "Orqaga",
                search: "Qidirish...",
                no_data: "Ma'lumot yo'q",
                actions: "Amallar",
                view: "Ko'rish",
                edit: "Tahrirlash",
                delete: "O'chirish",
                status: "Holati",
                active: "Faol",
                inactive: "Faol emas",
                blocked: "Bloklangan",
                frozen: "Muzlatilgan",
                total: "Jami",
                average: "O'rtacha",
                dashboard: "Dashboard",
                teachers: "O'qituvchilar",
                students: "O'quvchilar",
                payments: "To'lovlar",
                reports: "Hisobotlar",
                subjects: "Fanlar",
                settings: "Sozlamalar",
                logout: "Chiqish",
                all: "Luna",
                attendance: "Davomat",
                profile: "Profil",
                staff: "Xodimlar",
                notifications: "Bildirishnomalar",
                settings_title: "Sozlamalar",
                settings_subtitle: "Tizim sozlamalarini boshqaring",
                full_name: "To'liq ism",
                phone: "Telefon",
                school_name: "O'quv markazi nomi",
                appearance: "Tashqi ko'rinish",
                language: "Til",
                light: "Yorug'",
                dark: "Qorong'u",
                auto: "Avto",
                danger_zone: "Xavfli hudud",
                delete_account_warning: "Hisobingizni o'chirishni xohlaysizmi? Bu amal qaytarib bo'lmaydi!",
                delete_account: "Hisobni o'chirish",
                teacher_profile: "O'qituvchi profili",
                add_teacher: "Yangi qo'shish",
                teacher_subject: "Fani",
                students_count: "O'quvchilar",
                salary: "Oylik maosh",
                birth_date: "Tug'ilgan sana",
                age: "Yosh",
                monthly_payment: "Oylik to'lov",
                select_teacher: "O'qituvchi tanlang",
                student_profile: "O'quvchi profili",
                add_student: "Yangi qo'shish",
                student_teacher: "O'qituvchi",
                total_xp_label: "XP",
                group: "Guruh",
                add_payment: "Yangi qo'shish",
                payment_amount: "Summa",
                payment_month: "Oy",
                payment_status: "Holati",
                paid: "To'langan",
                pending: "Kutilmoqda",
                unpaid: "To'lanmagan",
                student_fee: "O'quvchi to'lovi",
                teacher_salary: "O'qituvchi maoshi",
                present: "Keldi",
                absent: "Kelmadi",
                absent_reason: "Sababli",
                not_marked: "Belgilanmagan",
                reason_placeholder: "Sabab yozing...",
                teacher_marks_attendance: "Faqat o'qituvchi belgilaydi",
                add_subject: "Yangi qo'shish",
                subject_name: "Fan nomi",
                price: "Narxi",
                teacher: "O'qituvchi",
                reports_title: "Hisobotlar",
                teachers_report: "O'qituvchilar hisoboti",
                students_report: "O'quvchilar hisoboti",
                xp_report: "XP hisoboti",
                attendance_report: "Davomat hisoboti",
                reports_desc: "Barcha statistik ma'lumotlar",
                add_staff: "Yangi qo'shish",
                staff_profile: "Xodim profili",
                position: "Lavozimi",
                yearly_salary: "Yillik maosh",
                daily_salary: "Kunlik maosh",
                total_staff: "Jami Xodimlar",
                active_staff: "Faol Xodimlar",
                inactive_staff: "Faol emas",
                frozen_staff: "Muzlatilgan",
                total_teachers: "Jami O'qituvchilar",
                total_students: "Jami O'quvchilar",
                total_xp: "Jami XP",
                today_attendance: "Bugungi davomat",
                days_left: "Qolgan kun",
                end_date: "Tugash vaqti",
                type: "Turi",
                expired: "Muddati tugagan",
                monthly: "Oylik",
                sixmonths: "6 oylik",
                yearly: "Yillik",
                none: "Yo'q",
                subscription_status: "Holati",
                subscription_type: "Turi",
                subscription_end: "Tugash vaqti",
                subscription_days: "Qolgan kun"
            }
        },
        ru: {
            name: "Русский",
            flagSvg: `<svg width="24" height="16" viewBox="0 0 24 16" xmlns="http://www.w3.org/2000/svg">
  <rect width="24" height="16" fill="#ffffff"/>
  <rect y="5.33" width="24" height="5.34" fill="#0039a6"/>
  <rect y="10.67" width="24" height="5.33" fill="#d52b1e"/>
</svg>`,
            translations: {
                login: "Войти в систему",
                email: "Электронная почта",
                password: "Пароль",
                login_btn: "Войти",
                email_placeholder: "customer@example.com",
                password_placeholder: "••••••••",
                copyright: "© 2026 CludeCRM",
                version: "",
                loading: "Загрузка...",
                success: "Успешно!",
                error: "Произошла ошибка!",
                network_error: "Ошибка сети! Попробуйте снова.",
                all_fields_required: "Заполните все поля!",
                save: "Сохранить",
                cancel: "Отмена",
                back: "Назад",
                search: "Поиск...",
                no_data: "Нет данных",
                actions: "Действия",
                view: "Просмотр",
                edit: "Редактировать",
                delete: "Удалить",
                status: "Статус",
                active: "Активный",
                inactive: "Неактивный",
                blocked: "Заблокирован",
                frozen: "Заморожен",
                total: "Всего",
                average: "Среднее",
                dashboard: "Панель управления",
                teachers: "Учителя",
                students: "Ученики",
                payments: "Платежи",
                reports: "Отчеты",
                subjects: "Предметы",
                settings: "Настройки",
                logout: "Выйти",
                all: "Luna",
                attendance: "Посещаемость",
                profile: "Профиль",
                staff: "Сотрудники",
                notifications: "Уведомления",
                settings_title: "Настройки",
                settings_subtitle: "Управление настройками системы",
                full_name: "Полное имя",
                phone: "Телефон",
                school_name: "Название учебного центра",
                appearance: "Внешний вид",
                language: "Язык",
                light: "Светлая",
                dark: "Тёмная",
                auto: "Авто",
                danger_zone: "Опасная зона",
                delete_account_warning: "Вы уверены, что хотите удалить аккаунт? Это действие необратимо!",
                delete_account: "Удалить аккаунт",
                teacher_profile: "Профиль учителя",
                add_teacher: "Добавить",
                teacher_subject: "Предмет",
                students_count: "Ученики",
                salary: "Зарплата",
                birth_date: "Дата рождения",
                age: "Возраст",
                monthly_payment: "Ежемесячный платёж",
                select_teacher: "Выберите учителя",
                student_profile: "Профиль ученика",
                add_student: "Добавить",
                student_teacher: "Учитель",
                total_xp_label: "XP",
                group: "Группа",
                add_payment: "Добавить",
                payment_amount: "Сумма",
                payment_month: "Месяц",
                payment_status: "Статус",
                paid: "Оплачен",
                pending: "В ожидании",
                unpaid: "Не оплачен",
                student_fee: "Плата ученика",
                teacher_salary: "Зарплата учителя",
                present: "Пришёл",
                absent: "Не пришёл",
                absent_reason: "По причине",
                not_marked: "Не отмечен",
                reason_placeholder: "Напишите причину...",
                teacher_marks_attendance: "Только учитель отмечает",
                add_subject: "Добавить",
                subject_name: "Название предмета",
                price: "Цена",
                teacher: "Учитель",
                reports_title: "Отчеты",
                teachers_report: "Отчет по учителям",
                students_report: "Отчет по ученикам",
                xp_report: "Отчет по XP",
                attendance_report: "Отчет по посещаемости",
                reports_desc: "Вся статистическая информация",
                add_staff: "Добавить",
                staff_profile: "Профиль сотрудника",
                position: "Должность",
                yearly_salary: "Годовая зарплата",
                daily_salary: "Дневная зарплата",
                total_staff: "Всего сотрудников",
                active_staff: "Активные сотрудники",
                inactive_staff: "Неактивные",
                frozen_staff: "Замороженные",
                total_teachers: "Всего учителей",
                total_students: "Всего учеников",
                total_xp: "Всего XP",
                today_attendance: "Посещаемость сегодня",
                days_left: "Осталось дней",
                end_date: "Дата окончания",
                type: "Тип",
                expired: "Истек",
                monthly: "Ежемесячный",
                sixmonths: "6 месяцев",
                yearly: "Годовой",
                none: "Нет",
                subscription_status: "Статус",
                subscription_type: "Тип",
                subscription_end: "Дата окончания",
                subscription_days: "Осталось дней"
            }
        },
        en: {
            name: "English",
            flagSvg: `<svg width="24" height="16" viewBox="0 0 24 16" xmlns="http://www.w3.org/2000/svg">
  <rect width="24" height="16" fill="#012169"/>
  <path d="M0 0l24 16M24 0L0 16" stroke="#ffffff" stroke-width="3.2"/>
  <path d="M0 0l24 16M24 0L0 16" stroke="#c8102e" stroke-width="1.6"/>
  <path d="M12 0v16M0 8h24" stroke="#ffffff" stroke-width="3.2"/>
  <path d="M12 0v16M0 8h24" stroke="#c8102e" stroke-width="1.6"/>
</svg>`,
            translations: {
                login: "Login to system",
                email: "Email",
                password: "Password",
                login_btn: "Login",
                email_placeholder: "customer@example.com",
                password_placeholder: "••••••••",
                copyright: "© 2026 CludeCRM",
                version: "",
                loading: "Loading...",
                success: "Success!",
                error: "An error occurred!",
                network_error: "Network error! Please try again.",
                all_fields_required: "Please fill in all fields!",
                save: "Save",
                cancel: "Cancel",
                back: "Back",
                search: "Search...",
                no_data: "No data",
                actions: "Actions",
                view: "View",
                edit: "Edit",
                delete: "Delete",
                status: "Status",
                active: "Active",
                inactive: "Inactive",
                blocked: "Blocked",
                frozen: "Frozen",
                total: "Total",
                average: "Average",
                dashboard: "Dashboard",
                teachers: "Teachers",
                students: "Students",
                payments: "Payments",
                reports: "Reports",
                subjects: "Subjects",
                settings: "Settings",
                logout: "Logout",
                all: "Luna",
                attendance: "Attendance",
                profile: "Profile",
                staff: "Staff",
                notifications: "Notifications",
                settings_title: "Settings",
                settings_subtitle: "Manage system settings",
                full_name: "Full name",
                phone: "Phone",
                school_name: "School name",
                appearance: "Appearance",
                language: "Language",
                light: "Light",
                dark: "Dark",
                auto: "Auto",
                danger_zone: "Danger zone",
                delete_account_warning: "Are you sure you want to delete your account? This action cannot be undone!",
                delete_account: "Delete account",
                teacher_profile: "Teacher Profile",
                add_teacher: "Add",
                teacher_subject: "Subject",
                students_count: "Students",
                salary: "Salary",
                birth_date: "Birth date",
                age: "Age",
                monthly_payment: "Monthly payment",
                select_teacher: "Select Teacher",
                student_profile: "Student Profile",
                add_student: "Add",
                student_teacher: "Teacher",
                total_xp_label: "XP",
                group: "Group",
                add_payment: "Add",
                payment_amount: "Amount",
                payment_month: "Month",
                payment_status: "Status",
                paid: "Paid",
                pending: "Pending",
                unpaid: "Unpaid",
                student_fee: "Student Fee",
                teacher_salary: "Teacher Salary",
                present: "Present",
                absent: "Absent",
                absent_reason: "Absent with reason",
                not_marked: "Not marked",
                reason_placeholder: "Write reason...",
                teacher_marks_attendance: "Only teacher marks",
                add_subject: "Add",
                subject_name: "Subject name",
                price: "Price",
                teacher: "Teacher",
                reports_title: "Reports",
                teachers_report: "Teachers report",
                students_report: "Students report",
                xp_report: "XP report",
                attendance_report: "Attendance report",
                reports_desc: "All statistical information",
                add_staff: "Add",
                staff_profile: "Staff Profile",
                position: "Position",
                yearly_salary: "Yearly salary",
                daily_salary: "Daily salary",
                total_staff: "Total Staff",
                active_staff: "Active Staff",
                inactive_staff: "Inactive",
                frozen_staff: "Frozen",
                total_teachers: "Total Teachers",
                total_students: "Total Students",
                total_xp: "Total XP",
                today_attendance: "Today's Attendance",
                days_left: "Days Left",
                end_date: "End Date",
                type: "Type",
                expired: "Expired",
                monthly: "Monthly",
                sixmonths: "6 Months",
                yearly: "Yearly",
                none: "None",
                subscription_status: "Status",
                subscription_type: "Type",
                subscription_end: "End Date",
                subscription_days: "Days Left"
            }
        }
    },

    getLanguage() {
        return this.currentLanguage;
    },

    t(key) {
        const cacheKey = this.currentLanguage + ':' + key;
        if (this._cache[cacheKey]) return this._cache[cacheKey];
        const translations = this.languages[this.currentLanguage]?.translations || this.languages.uz.translations;
        const result = translations[key] || key;
        this._cache[cacheKey] = result;
        return result;
    },

    setLanguage(lang) {
        if (!this.languages[lang] || this._isUpdating) return;
        
        this._isUpdating = true;
        this.currentLanguage = lang;
        localStorage.setItem('admin-language', lang);
        localStorage.setItem('admin-language-at', Date.now().toString());
        this._cache = {};
        
        this.updateUI();
        
        document.dispatchEvent(new CustomEvent('i18n:language-changed', { 
            detail: { language: lang } 
        }));
        
        this.saveLanguageToServer(lang);
        
        setTimeout(() => {
            this._isUpdating = false;
        }, 100);
    },

    updateUI() {
        (function () {
            document.querySelectorAll('[data-i18n]').forEach(el => {
                const key = el.dataset.i18n;
                const translation = this.t(key);
                if (translation && el.textContent !== translation) {
                    el.textContent = translation;
                }
            });

            document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
                const key = el.dataset.i18nPlaceholder;
                const translation = this.t(key);
                if (translation) {
                    el.placeholder = translation;
                }
            });

            document.querySelectorAll('select option[data-i18n]').forEach(option => {
                const key = option.dataset.i18n;
                const translation = this.t(key);
                if (translation !== key && option.textContent.trim() !== translation) {
                    option.textContent = translation;
                }
            });

            document.querySelectorAll('.lang-option').forEach(el => {
                const lang = el.dataset.lang;
                const langData = this.languages[lang];
                if (langData) {
                    const flagContainer = el.querySelector('.flag-container');
                    if (flagContainer) {
                        flagContainer.innerHTML = langData.flagSvg || langData.flag;
                    }
                    const nameSpan = el.querySelector('.lang-name');
                    if (nameSpan) {
                        nameSpan.textContent = langData.name;
                    }
                }
                el.classList.toggle('active', lang === this.currentLanguage);
            });

            document.documentElement.lang = this.currentLanguage;
            if (window.I18NEngine) window.I18NEngine.apply();
            document.documentElement.classList.remove('i18n-pending');
        }).call(this);
    },

    async saveLanguageToServer(lang) {
        try {
            const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
            if (!token) return;
            // Keep cached profile in sync too
            try {
                ['localStorage','sessionStorage'].forEach(store => {
                    const raw = window[store].getItem('customerUser');
                    if (raw) { const u = JSON.parse(raw); u.language = lang; window[store].setItem('customerUser', JSON.stringify(u)); }
                });
            } catch (e) {}
            const base = (typeof API !== 'undefined' && API.baseURL) || 'https://cloud-api-lb.xojiakbarxasanboyev28.workers.dev';
            // keepalive: request completes even if user immediately navigates to another page
            await fetch(base + '/api/auth/language', {
                method: 'PUT', keepalive: true, credentials: 'include',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                body: JSON.stringify({ language: lang })
            });
        } catch (error) {
            console.error('❌ Til serverga saqlashda xatolik:', error);
        }
    },

    async loadLanguageFromServer() {
        // b73: local choice is the single source of truth. Server value is
        // adopted ONLY when no local choice exists; it must never overwrite
        // a locally selected language (that caused RU/EN -> UZ revert).
        const local = localStorage.getItem('admin-language');
        try {
            const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
            if (!token) return;
            const data = await API.getProfile();
            const serverLang = data && data.success && data.user && data.user.language;
            if (!serverLang || !this.languages[serverLang]) return;
            if (!local) {
                this.currentLanguage = serverLang;
                localStorage.setItem('admin-language', serverLang);
                this._cache = {};
                this.updateUI();
                document.dispatchEvent(new CustomEvent('i18n:language-changed', {
                    detail: { language: serverLang }
                }));
            } else if (serverLang !== local) {
                // Repair stale server value so other devices agree
                this.saveLanguageToServer(local);
            }
        } catch (error) {
            console.error('❌ Til serverdan yuklashda xatolik:', error);
        }
    },

    createLanguageSelector() {
        const container = document.createElement('div');
        container.className = 'language-selector';
        container.id = 'languageSelectorContainer';
        
        Object.keys(this.languages).forEach(lang => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `lang-option ${lang === this.currentLanguage ? 'active' : ''}`;
            btn.dataset.lang = lang;
            
            const langData = this.languages[lang];
            
            btn.innerHTML = `
                <span class="flag-container">${langData.flagSvg || langData.flag || '🏳️'}</span>
                <span class="lang-name">${langData.name}</span>
            `;
            
            btn.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                this.setLanguage(lang);
            });
            
            container.appendChild(btn);
        });
        
        return container;
    }
};

// ============================================================
// ⭐ BAYROQ STILLARI
// ============================================================
const style = document.createElement('style');
style.textContent = `
    .language-selector {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        padding: 4px 0;
    }
    
    .lang-option {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 16px;
        border: 2px solid var(--border-color);
        border-radius: 10px;
        background: var(--bg-card);
        color: var(--text-primary);
        cursor: pointer;
        font-size: 0.85rem;
        transition: border-color .2s ease, background-color .2s ease;
        font-weight: 500;
    }
    
    .lang-option .flag-container {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 20px;
        border-radius: 4px;
        overflow: hidden;
        flex-shrink: 0;
        box-shadow: 0 1px 4px rgba(0,0,0,0.1);
    }
    
    .lang-option .flag-container svg {
        width: 100%;
        height: 100%;
        display: block;
    }
    
    .lang-option .lang-name {
        font-size: 0.8rem;
        font-weight: 500;
    }
    
    
    .lang-option.active {
        border-color: var(--text-primary);
        background: var(--bg-active);
        font-weight: 600;
    }
    
    [data-theme="dark"] .lang-option.active {
        background: var(--bg-active);
        border-color: var(--text-primary);
    }
    
    

    /* b72: hover never moves anything (color/shadow only); language buttons have no hover at all */
    .lang-option:hover { border-color: var(--border-color); background: var(--bg-card); box-shadow: none; transform: none; }
    .lang-option.active:hover { border-color: var(--text-primary); background: var(--bg-active); }
    button:hover, .btn:hover, a:hover, .nav-link:hover, .card:hover, .stat-card:hover,
    .ai-btn:hover, .ai-chip:hover, .ai-img-btn:hover, .btn-glossy:hover, .btn-apple-glossy:hover,
    .btn-add-money:hover, .btn-excel:hover, .btn-pdf:hover, .theme-toggle:hover,
    .theme-toggle-btn:hover, .theme-toggle-header:hover, .back-button:hover,
    .salary-item:hover, .lesson-remove:hover, .calc-hist-del:hover, .notification-link:hover {
        transform: none !important;
    }

    @media (max-width: 480px) {
        .lang-option {
            padding: 6px 12px;
            font-size: 0.75rem;
        }
        
        .lang-option .flag-container {
            width: 24px;
            height: 16px;
        }
    }
`;
document.head.appendChild(style);

// ============================================================
// ⭐ SAHIFA YUKLANGANDA
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    // b73: apply local language immediately (no server wait -> no UZ flash/revert)
    I18N.updateUI();
    I18N.loadLanguageFromServer();
    
    const container = document.getElementById('languageSelector');
    if (container && container.children.length === 0) {
        const selector = I18N.createLanguageSelector();
        container.appendChild(selector);
    }
    
    console.log('✅ I18N yuklandi!');
});

window.I18N = I18N;
console.log('✅ i18n.js yuklandi (To\'liq tarjimalar bilan)');

// ============================================================
// ⭐ TO'LIQ SAHIFA TARJIMASI (b72)
// Exact UI phrases + dynamic patterns; user data is not translated
// because only known Uzbek UI strings are replaced.
// ============================================================
(function () {
    const PHRASES = window.I18N_PHRASES || {};
    const norm = s => String(s).replace(/[‘’ʻʼ`´]/g, "'").replace(/\s+/g, ' ').trim();
    const byNorm = new Map();
    Object.keys(PHRASES).forEach(k => byNorm.set(norm(k), PHRASES[k]));

    // Extra core vocabulary / dynamic fragments not always present as full strings
    const EXTRA = {
        "Dushanba": ["Понедельник", "Monday"], "Seshanba": ["Вторник", "Tuesday"],
        "Chorshanba": ["Среда", "Wednesday"], "Payshanba": ["Четверг", "Thursday"],
        "Juma": ["Пятница", "Friday"], "Shanba": ["Суббота", "Saturday"], "Yakshanba": ["Воскресенье", "Sunday"],
        "DUSH": ["ПН", "MON"], "SESH": ["ВТ", "TUE"], "CHOR": ["СР", "WED"], "PAY": ["ЧТ", "THU"],
        "JUMA": ["ПТ", "FRI"], "SHAN": ["СБ", "SAT"], "YAK": ["ВС", "SUN"],
        "Yanvar": ["Январь", "January"], "Fevral": ["Февраль", "February"], "Mart": ["Март", "March"],
        "Aprel": ["Апрель", "April"], "May": ["Май", "May"], "Iyun": ["Июнь", "June"],
        "Iyul": ["Июль", "July"], "Avgust": ["Август", "August"], "Sentabr": ["Сентябрь", "September"],
        "Oktabr": ["Октябрь", "October"], "Noyabr": ["Ноябрь", "November"], "Dekabr": ["Декабрь", "December"],
        "yanvar": ["января", "January"], "fevral": ["февраля", "February"], "mart": ["марта", "March"],
        "aprel": ["апреля", "April"], "may": ["мая", "May"], "iyun": ["июня", "June"],
        "iyul": ["июля", "July"], "avgust": ["августа", "August"], "sentabr": ["сентября", "September"],
        "oktabr": ["октября", "October"], "noyabr": ["ноября", "November"], "dekabr": ["декабря", "December"],
        "ta": ["шт.", "pcs"], "so'm": ["сум", "UZS"], "kun": ["дней", "days"], "oy": ["мес.", "mo."],
        "yil": ["лет", "years"], "soat": ["часов", "hours"], "daqiqa": ["минут", "minutes"], "piyoda": ["пешком", "walking"], "soniya": ["секунд", "seconds"],
        "oldin": ["назад", "ago"], "keyin": ["через", "in"], "hozir": ["сейчас", "now"],
        "Bugun": ["Сегодня", "Today"], "Kecha": ["Вчера", "Yesterday"], "Ertaga": ["Завтра", "Tomorrow"],
        "Hozir faol": ["Активно сейчас", "Active now"], "Joriy": ["Текущее", "Current"],
        "Ulangan qurilmalar": ["Подключённые устройства", "Connected devices"],
        "Nusxalandi": ["Скопировано", "Copied"],
        "Birinchi kirish": ["Первый вход", "First login"],
        "Oxirgi kirish": ["Последний вход", "Last login"],
        "Oxirgi faollik": ["Последняя активность", "Last activity"],
        "Joylashuv noma'lum": ["Местоположение неизвестно", "Location unknown"],
        "IP manzilni nusxalash": ["Скопировать IP-адрес", "Copy IP address"],
        "Qurilmalar topilmadi": ["Устройства не найдены", "No devices found"],
        "Qurilmalarni yuklab bo'lmadi": ["Не удалось загрузить устройства", "Could not load devices"],
        "Qurilma nomini o'zgartirish": ["Переименовать устройство", "Rename device"],
        "Sessiyani tugatish": ["Завершить сессию", "End session"],
        "Mahalliy tarmoq": ["Локальная сеть", "Local network"],
        "Qurilmalar": ["Устройства", "Devices"], "Barchasini tugatish": ["Завершить все", "End all sessions"],
        "Tugatish": ["Завершить", "End session"], "Boshqa qurilmalar": ["Другие устройства", "Other devices"],
        "Boshqa qurilmalar mavjud emas": ["Других устройств нет", "No other devices"],
        "Sizning hisobingizga ulangan qurilmalar": ["Устройства, подключённые к вашему аккаунту", "Devices connected to your account"],
        "Kirish": ["Войти", "Log in"], "Chiqish": ["Выйти", "Log out"],
        "Tasdiqlash": ["Подтвердить", "Confirm"], "Davom ettirish": ["Продолжить", "Continue"],
        "Manbalar": ["Источники", "Sources"], "Bajarildi": ["Выполнено", "Done"],
        "Ishlayapman...": ["Работаю...", "Working..."], "Reja tuzayapman...": ["Составляю план...", "Making a plan..."],
        "Thinking...": ["Думаю...", "Thinking..."],
        "Yangi chat": ["Новый чат", "New chat"], "Eski chatlar": ["Старые чаты", "Old chats"],
        "Xabar yozing...": ["Напишите сообщение...", "Type a message..."],
        "daqiqa oldin": ["минут назад", "minutes ago"], "soat oldin": ["часов назад", "hours ago"],
        "kun oldin": ["дней назад", "days ago"], "soniya oldin": ["секунд назад", "seconds ago"],
        "Xatolik": ["Ошибка", "Error"], "Muvaffaqiyatli": ["Успешно", "Successful"],
        "kun qoldi": ["дней осталось", "days left"], "oy qoldi": ["мес. осталось", "months left"],
        "ta o'quvchi": ["учеников", "students"], "ta o'qituvchi": ["учителей", "teachers"],
        "ta xodim": ["сотрудников", "staff"], "ta guruh": ["групп", "groups"], "ta fan": ["предметов", "subjects"],
        "ta to'lov": ["платежей", "payments"], "ta xabar": ["сообщений", "messages"],
        "Qarz yo'q": ["Нет долга", "No debt"],
        "Qarz bor": ["Есть долг", "Has debt"],
        "Qarz": ["Долг", "Debt"],
        "Qarzdor": ["Должник", "Debtor"],
        "Qarzdorlar": ["Должники", "Debtors"],
        "Qarz topilmadi!": ["Долг не найден!", "No debt found!"],
        "ta qarz": ["долгов", "debts"],
        "Barcha lavozimlar": ["Все должности", "All positions"],
        "Barcha holat": ["Все статусы", "All statuses"],
        "Barcha guruhlar": ["Все группы", "All groups"],
        "Barcha fanlar": ["Все предметы", "All subjects"],
        "Barcha o'qituvchilar": ["Все учителя", "All teachers"],
        "Barcha o'quvchilar": ["Все ученики", "All students"],
        "Barcha xodimlar": ["Все сотрудники", "All staff"],
        "Barcha to'lovlar": ["Все платежи", "All payments"],
        "Barcha usullar": ["Все способы", "All methods"],
        "Barchasi": ["Все", "All"],
        "Hammasi": ["Все", "All"],
        "Faol": ["Активен", "Active"],
        "Nofaol": ["Неактивен", "Inactive"],
        "Faol emas": ["Неактивен", "Inactive"],
        "Muzlatilgan": ["Заморожен", "Frozen"],
        "Bloklangan": ["Заблокирован", "Blocked"],
        "Bekor qilingan": ["Отменён", "Cancelled"],
        "Oylik oladi (oy oxirida)": ["Получает ежемесячно (в конце месяца)", "Paid monthly (at the end of the month)"],
        "Oylik oladi (oldindan / oy boshida)": ["Получает ежемесячно (заранее / в начале месяца)", "Paid monthly (in advance / at the start of the month)"],
        "Oylik oladi, oy oxirida": ["Получает ежемесячно, в конце месяца", "Paid monthly, at the end of the month"],
        "Oylik oladi, oldindan (oy boshida)": ["Получает ежемесячно, заранее (в начале месяца)", "Paid monthly, in advance (at the start of the month)"],
        "Oylik (oy oxirida)": ["Ежемесячно (в конце месяца)", "Monthly (at the end of the month)"],
        "Oylik (oldindan / oy boshida)": ["Ежемесячно (заранее / в начале месяца)", "Monthly (in advance / at the start of the month)"],
        "Oylik (oldindan)": ["Ежемесячно (заранее)", "Monthly (in advance)"],
        "Oylik oladi": ["Получает ежемесячно", "Paid monthly"],
        "Kunlik oladi": ["Получает ежедневно", "Paid daily"],
        "Haftalik oladi": ["Получает еженедельно", "Paid weekly"],
        "Yillik oladi": ["Получает ежегодно", "Paid yearly"],
        "oy oxirida": ["в конце месяца", "at the end of the month"],
        "oy boshida": ["в начале месяца", "at the start of the month"],
        "oldindan": ["заранее", "in advance"],
        "Tozalovchi": ["Уборщик", "Cleaner"],
        "Tamirlovchi": ["Ремонтник", "Repairman"],
        "Haydovchi": ["Водитель", "Driver"],
        "Oshpaz": ["Повар", "Cook"],
        "Farrosh": ["Дворник", "Janitor"],
        "Qorovul": ["Охранник", "Guard"],
        "Ofitsiant": ["Официант", "Waiter"],
        "Buxgalter": ["Бухгалтер", "Accountant"],
        "Kotib": ["Секретарь", "Secretary"],
        "Menejer": ["Менеджер", "Manager"],
        "Mutaxassis": ["Специалист", "Specialist"],
        "Yordamchi": ["Помощник", "Assistant"],
        "Administrator": ["Администратор", "Administrator"],
        "Admin": ["Админ", "Admin"],
        "Xodim": ["Сотрудник", "Staff member"],
        "Boshqa": ["Другое", "Other"],
        "Yangilandi!": ["Обновлено!", "Updated!"],
        "Ma'lumot yo'q": ["Нет данных", "No data"],
        "Qidirilmoqda...": ["Поиск...", "Searching..."],
        "Yuklab bo'lmadi": ["Не удалось загрузить", "Failed to load"],
        "Yuborishda xatolik!": ["Ошибка отправки!", "Error sending!"],
        "Yuborilmadi": ["Не отправлено", "Not sent"],
        "Yuborildi": ["Отправлено", "Sent"],
        "Saqlash xatosi": ["Ошибка сохранения", "Save error"],
        "Yuklash xatosi": ["Ошибка загрузки", "Load error"],
        "Tarmoq xatosi": ["Ошибка сети", "Network error"],
        "Tarmoq xatosi!": ["Ошибка сети!", "Network error!"],
        "Xatolik!": ["Ошибка!", "Error!"],
        "Xato!": ["Ошибка!", "Error!"],
        "Bot ulandi": ["Бот подключён", "Bot connected"],
        "Davomat Telegramga yuborildi!": ["Посещаемость отправлена в Telegram!", "Attendance sent to Telegram!"],
        "Davomat qilish": ["Отметить посещаемость", "Mark attendance"],
        "Guruh tanlang...": ["Выберите группу...", "Select a group..."],
        "Fan tanlang...": ["Выберите предмет...", "Select a subject..."],
        "Tanlang...": ["Выберите...", "Select..."],
        "Dars qo'shish": ["Добавить урок", "Add lesson"],
        "Boshqa (o'zim yozaman)": ["Другое (напишу сам)", "Other (I'll type it)"],
        "Boshqa (qo'lda yozish)": ["Другое (ввести вручную)", "Other (type manually)"],
        "Guruh rasmi": ["Фото группы", "Group photo"],
        "Nomini o'zgartirish": ["Переименовать", "Rename"],
        "To'xtatish": ["Остановить", "Stop"],
        "Barchasini ko'rsatish": ["Показать всё", "Show all"],
        "Yig'ish": ["Свернуть", "Collapse"],
        "Yuklanyapman...": ["Загружаю...", "Uploading..."],
        "Yuklandi!": ["Загружено!", "Uploaded!"],
        "Orqa kamera": ["Задняя камера", "Rear camera"],
        "Old kamera": ["Передняя камера", "Front camera"],
        "Old kameraga o'tish": ["Переключить на переднюю камеру", "Switch to front camera"],
        "Telefon raqami kiritilmagan": ["Номер телефона не введён", "Phone number not entered"],
        "Qarzdorlarni ko'rsat": ["Покажи должников", "Show debtors"],
        "Bugungi davomat qanday?": ["Какая посещаемость сегодня?", "How is today's attendance?"],
        "To'lov usullari ulushini grafik qil": ["Сделай график доли способов оплаты", "Chart the payment method share"],
        "O'quv markazi uchun rasm generatsiya qil": ["Сгенерируй изображение учебного центра", "Generate an image for the education center"],
        "Fan nomini kiritish shart!": ["Название предмета обязательно!", "Subject name is required!"],
        "Haqiqatan ham bu to'lovni o'chirmoqchimisiz?": ["Вы действительно хотите удалить этот платёж?", "Are you sure you want to delete this payment?"],
        "To'lov o'chirildi!": ["Платёж удалён!", "Payment deleted!"],
        "Qurilmalarni yuklab bo'lmadi": ["Не удалось загрузить устройства", "Failed to load devices"],
        "Sabab yozilishi shart!": ["Причина обязательна!", "A reason is required!"],
        "Saqlanmadi": ["Не сохранено", "Not saved"],
        "Telegramga yuborish xatosi": ["Ошибка отправки в Telegram", "Telegram send error"],
        "Yuborgan: Men": ["Отправитель: Я", "Sent by: Me"],
        "Yuborgan": ["Отправитель", "Sent by"],
        "Ruxsat yo'q yoki obuna faol emas": ["Нет доступа или подписка неактивна", "No access or subscription inactive"],
        "Obuna tugashiga": ["До окончания подписки", "Until subscription ends"],
        "kun qoldi!": ["дней осталось!", "days left!"],
        "soat qoldi": ["часов осталось", "hours left"],
        "daqiqa qoldi": ["минут осталось", "minutes left"],
        "Vaqti keldi": ["Время пришло", "Due now"],
        "Muddati o'tgan": ["Просрочено", "Overdue"],
        "Qolgan vaqt": ["Осталось времени", "Time left"],
        "Taymer": ["Таймер", "Timer"],
        "kun": ["дней", "days"],
        "oy": ["мес.", "mo."],
        "hafta": ["недель", "weeks"],
        "Nechta ko'rsatilsin": ["Сколько показывать", "Show per page"],
        "O'qituvchi haqida qo'shimcha ma'lumot...": ["Дополнительная информация об учителе...", "Additional info about the teacher..."],
        "Davomat yuklandi": ["Посещаемость загружена", "Attendance loaded"],
        "Guruhlar yuklandi": ["Группы загружены", "Groups loaded"],
        "Dashboard ma'lumotlari yuklandi": ["Данные панели загружены", "Dashboard data loaded"],
        "Dashboard yuklandi": ["Панель загружена", "Dashboard loaded"],
        "Fanlar yuklandi": ["Предметы загружены", "Subjects loaded"],
        "O'qituvchilar yuklandi": ["Учителя загружены", "Teachers loaded"],
        "Xodimlar yuklandi": ["Сотрудники загружены", "Staff loaded"],
        "O'quvchilar yuklandi": ["Ученики загружены", "Students loaded"],
        "Sozlamalar yuklandi": ["Настройки загружены", "Settings loaded"],
        "To'lovlar yuklandi": ["Платежи загружены", "Payments loaded"],
        "Hisobotlar yuklandi": ["Отчёты загружены", "Reports loaded"],
        "Bildirishnomalar yuklandi": ["Уведомления загружены", "Notifications loaded"],
        "Ma'lumotlar yuklandi": ["Данные загружены", "Data loaded"],
        "✅ Telegram sozlamalari saqlandi!": ["✅ Настройки Telegram сохранены!", "✅ Telegram settings saved!"],
        "Webhook o'rnatildi!": ["Вебхук установлен!", "Webhook set up!"],
        "Yuborilgan va muzlatilgan": ["Отправлено и заморожено", "Sent and frozen"],
        "Davomat modali yuklanmagan! Sahifani yangilang.": ["Модальное окно посещаемости не загружено! Обновите страницу.", "Attendance modal not loaded! Refresh the page."],
        "Sahifani yangilang": ["Обновите страницу", "Refresh the page"],
        "Email": ["Эл. почта", "Email"], "Email *": ["Эл. почта *", "Email *"],
        "Elektron pochta": ["Эл. почта", "Email"],
        "dushanba": ["понедельник", "Monday"], "seshanba": ["вторник", "Tuesday"],
        "chorshanba": ["среда", "Wednesday"], "payshanba": ["четверг", "Thursday"],
        "juma": ["пятница", "Friday"], "shanba": ["суббота", "Saturday"], "yakshanba": ["воскресенье", "Sunday"],
        "Dush": ["Пн", "Mon"], "Sesh": ["Вт", "Tue"], "Chor": ["Ср", "Wed"], "Pay": ["Чт", "Thu"],
        "Shan": ["Сб", "Sat"], "Yak": ["Вс", "Sun"],
        "Du": ["Пн", "Mo"], "Se": ["Вт", "Tu"], "Ch": ["Ср", "We"], "Pa": ["Чт", "Th"],
        "Ju": ["Пт", "Fr"], "Sh": ["Сб", "Sa"], "Ya": ["Вс", "Su"],
        "Hafta kunlari": ["Дни недели", "Weekdays"], "Ish kunlari": ["Рабочие дни", "Work days"],
        "Dars kunlari": ["Учебные дни", "Class days"],
        "Davomat qulflangan": ["Посещаемость заблокирована", "Attendance locked"],
        "Davomat yuklanmoqda...": ["Загрузка посещаемости...", "Loading attendance..."],
        "Darslar yuklanmadi. Internetni tekshirib, qayta urining.": ["Не удалось загрузить уроки. Проверьте интернет и попробуйте снова.", "Could not load lessons. Check your connection and try again."],
        "Qayta urinish": ["Повторить", "Retry"],
        "Qulfni ochish": ["Разблокировать", "Unlock"], "Qulflangan": ["Заблокировано", "Locked"],
        "Bugun dars yo'q": ["Сегодня нет урока", "No lesson today"],
        "Bugun ish yo'q": ["Сегодня нет работы", "No work today"],
        "Dars yo'q": ["Нет урока", "No lesson"], "Ish yo'q": ["Нет работы", "No work"],
        "Dam olish kuni": ["Выходной день", "Day off"],
        "Bugun dars kuni emas": ["Сегодня не учебный день", "Today is not a class day"],
        "Bugun ish kuni emas": ["Сегодня не рабочий день", "Today is not a work day"],
        "dars kuni emas": ["не учебный день", "not a class day"],
        "ish kuni emas": ["не рабочий день", "not a work day"],
        "Toggle theme": ["Сменить тему", "Toggle theme"], "Menu": ["Меню", "Menu"],
        "\"Dars kuni qo'shish\" tugmasini bosing": ["Нажмите кнопку «Добавить день урока»", "Click the \"Add lesson day\" button"],
        "\"{}\" davomatini Telegramga yuborishni tasdiqlaysizmi?": ["Подтверждаете отправку посещаемости «{}» в Telegram?", "Confirm sending attendance for \"{}\" to Telegram?"],
        "\"{}\" guruhi muvaffaqiyatli o'chirildi": ["Группа \"{}\" успешно удалена", "Group \"{}\" deleted successfully"],
        "\"{}\" guruhiga \"{}\" xabarini qayta yuborishni tasdiqlaysizmi?": ["Повторно отправить в группу \"{}\" сообщение \"{}\"?\n\n", "Resend the message to the group \"{}\": \"{}\"?\n\n"],
        "\"{}\" guruhiga \"{}\" xabarini qayta yuborishni tasdiqlaysizmi?": ["Повторно отправить в группу \"{}\" сообщение \"{}\"?", "Resend the message to the group \"{}\": \"{}\"?"],
        "(Profil narxi: {}) {}": ["(Цена в профиле: {}) {}", "(Profile price: {}) {}"],
        "(Profil: {}) {}": ["(Профиль: {}) {}", "(Profile: {}) {}"],
        "(kamida bitta dars majburiy)": ["(нужен хотя бы один урок)", "(at least one lesson is required)"],
        "({} dan keyin)": ["(через {})", "(in {})"],
        "({} gacha)": ["(до {})", "(until {})"],
        "({} ta amal)": ["({} действий)", "({} actions)"],
        "({} ta to'lanmagan)": ["(не оплачено: {})", "({} unpaid)"],
        ", {} o'tkazildi (botga ulanmagan)": [", пропущено: {} (не подключены к боту)", ", {} skipped (not connected to the bot)"],
        ", {} xato": [", ошибок: {}", ", {} errors"],
        "5 MB dan oshmasligi kerak!": ["Не должно превышать 5 МБ!", "Must not exceed 5 MB!"],
        "AQSH dollari": ["Доллар США", "US dollar"],
        "Admin": ["Админ", "Admin"],
        "Administrator": ["Администратор", "Administrator"],
        "Administrator sizga guruh biriktirishi kerak": ["Администратор должен назначить вам группу", "An administrator needs to assign you a group"],
        "Arab tili": ["Арабский язык", "Arabic"],
        "Avatar moduli yuklanmagan! Sahifani yangilang.": ["Модуль аватара не загружен! Обновите страницу.", "Avatar module not loaded! Refresh the page."],
        "Avto": ["Авто", "Auto"],
        "Avtomatik ijro vaqti:": ["Время автоматического выполнения:", "Automatic execution time:"],
        "Avval AI ni ulang (bepul):": ["Сначала подключите AI (бесплатно):", "First connect AI (free):"],
        "Avval davomatni belgilang va Saqlang!": ["Сначала отметьте посещаемость и сохраните!", "Mark attendance and save first!"],
        "Avval o'quvchi, o'qituvchi yoki xodimni tanlang!": ["Сначала выберите ученика, учителя или сотрудника!", "First select a student, teacher, or staff member!"],
        "Barcha adminlar": ["Все администраторы", "All administrators"],
        "Barcha majburiy maydonlarni to'ldiring!": ["Заполните все обязательные поля!", "Fill in all required fields!"],
        "Barcha maydonlarni to'ldiring!": ["Заполните все поля!", "Fill in all fields!"],
        "Barcha statistik ma'lumotlar": ["Все статистические данные", "All statistics"],
        "Barcha xabarlar o'qilgan deb belgilandi!": ["Все сообщения отмечены как прочитанные!", "All messages marked as read!"],
        "Barchasini belgilash": ["Отметить всё", "Select all"],
        "Barchasini o'chirish": ["Удалить все", "Delete all"],
        "Belgilanganlarni o'chirish": ["Удалить выбранные", "Delete selected"],
        "Belgilash": ["Отметить", "Mark"],
        "Bepul Gemini kalit: aistudio.google.com → Get API key → Create API key (yangi loyiha). 403 chiqsa loyiha tasdig'i kerak bo'ladi — xato matnida aytiladi. Rasm generatsiya ham ishlaydi.": ["Бесплатный ключ Gemini: aistudio.google.com → Get API key → Create API key (новый проект). Если появится 403, потребуется подтверждение проекта — об этом будет сказано в тексте ошибки. Генерация изображений тоже работает.", "Free Gemini key: aistudio.google.com → Get API key → Create API key (new project). If you get a 403, the project needs verification — the error message will say so. Image generation works too."],
        "Bepul Groq kalit: console.groq.com → API Keys → Create API Key. Juda tez ishlaydi. Rasm generatsiya bepul Pollinations orqali ishlaydi, kalit kerak emas.": ["Бесплатный ключ Groq: console.groq.com → API Keys → Create API Key. Работает очень быстро. Генерация изображений работает бесплатно через Pollinations, ключ не нужен.", "Free Groq key: console.groq.com → API Keys → Create API Key. Very fast. Image generation works free via Pollinations, no key needed."],
        "Bo'sh qoldirilsa eski parol saqlanadi": ["Если оставить пустым, сохранится старый пароль", "Leave blank to keep the current password"],
        "Boshlanish": ["Начало", "Start"],
        "Bosilsa natija olinadi": ["Нажмите, чтобы получить результат", "Press to get the result"],
        "Bot": ["Бот", "Bot"],
        "Bot Token": ["Токен бота", "Bot token"],
        "Bot Token kiritilishi shart!": ["Необходимо указать токен бота!", "Bot Token is required!"],
        "Bot saqlangan (kanal yo'q)": ["Бот сохранён (канала нет)", "Bot saved (no channel)"],
        "Bot token": ["Токен бота", "Bot token"],
        "Bot token kiritilishi shart!": ["Необходимо указать токен бота!", "Bot token is required!"],
        "Bot ulangan (kanal yo'q)": ["Бот подключён (канала нет)", "Bot connected (no channel)"],
        "Bot ulanmadi!": ["Бот не подключился!", "Bot failed to connect!"],
        "Bot uzildi.": ["Бот отключён.", "Bot disconnected."],
        "Bot va chat tekshirilmoqda...": ["Проверяются бот и чат...", "Checking bot and chat..."],
        "Bot va chat tekshirilmoqda...nWebhook o'rnatilmoqda...": ["Проверяются бот и чат...nУстанавливается webhook...", "Checking bot and chat...nSetting up webhook..."],
        "Bot yo'q": ["Нет бота", "No bot"],
        "Bot:": ["Бот:", "Bot:"],
        "Bot: @{}": ["Бот: @{}", "Bot: @{}"],
        "Botga ulangan xodimlar": ["Сотрудники, подключённые к боту", "Staff connected to the bot"],
        "Britaniya funti": ["Британский фунт", "British pound"],
        "Bu amal eski xabarni o'chirmaydi.": ["Это действие не удалит старое сообщение.", "This action will not delete the old message."],
        "Bu guruhda o'quvchilar yo'q": ["В этой группе нет учеников", "There are no students in this group"],
        "Bu guruhda o'quvchilar yo'q!": ["В этой группе нет учеников!", "There are no students in this group!"],
        "Bu guruhga alohida bot va kanal/guruh qo'shilmagan.": ["К этой группе не подключены отдельный бот и канал/группа.", "No separate bot and channel/group have been added to this group."],
        "Bu joriy qurilma — sessiyani tugatsangiz tizimdan chiqib ketasiz. Davom etasizmi?": ["Это текущее устройство — завершив сессию, вы выйдете из системы. Продолжить?", "This is the current device — ending the session will log you out. Continue?"],
        "Bu kunda dars va davomat mavjud emas": ["В этот день нет урока и посещаемости", "There is no lesson or attendance on this day"],
        "Bugun bu xodimda ish kuni emas. Qulfni ochib davomat belgilaysizmi?": ["Сегодня у этого сотрудника не рабочий день. Открыть замок и отметить посещаемость?", "Today is not a working day for this employee. Unlock and mark attendance?"],
        "Bugun {} kuni emas. Avval qulfni oching.": ["Сегодня не {} день. Сначала откройте замок.", "Today is not a {} day. Unlock it first."],
        "Bugun:": ["Сегодня:", "Today:"],
        "Bugungi davomat": ["Посещаемость за сегодня", "Today's attendance"],
        "Claude kalit: console.anthropic.com → API Keys. Rasm generatsiya bepul Pollinations orqali ishlaydi.": ["Ключ Claude: console.anthropic.com → API Keys. Генерация изображений работает бесплатно через Pollinations.", "Claude key: console.anthropic.com → API Keys. Image generation works for free via Pollinations."],
        "Dars": ["Урок", "Lesson"],
        "Dars boshlanish": ["Начало урока", "Lesson start"],
        "Dars boshlanish vaqti tugash vaqtidan oldin bo'lishi kerak!": ["Время начала урока должно быть раньше времени окончания!", "Lesson start time must be before the end time!"],
        "Dars jadvali yo'q": ["Нет расписания уроков", "No lesson schedule"],
        "Dars jadvalida barcha maydonlarni to'ldiring!": ["Заполните все поля в расписании уроков!", "Fill in all fields in the lesson schedule!"],
        "Dars jadvalini saqlashda xato": ["Ошибка при сохранении расписания уроков", "Error saving the lesson schedule"],
        "Dars tugash": ["Конец урока", "Lesson end"],
        "Dars vaqtlari kelganda xabarlar avtomatik yuboriladi.": ["Когда наступит время урока, сообщения отправятся автоматически.", "When lesson times arrive, messages are sent automatically."],
        "Dars xabarini o'chirishni tasdiqlaysizmi?": ["Подтверждаете удаление сообщения об уроке?\n\n", "Do you confirm deleting the lesson message?\n\n"],
        "Dars xabarini o'chirishni tasdiqlaysizmi?": ["Подтверждаете удаление сообщения об уроке?", "Do you confirm deleting the lesson message?"],
        "Dars xabarlari": ["Сообщения об уроках", "Lesson messages"],
        "Darsni o'chirish": ["Удалить урок", "Delete lesson"],
        "Dashboard": ["Панель управления", "Dashboard"],
        "Dashboardni yuklashda xatolik yuz berdi": ["Произошла ошибка при загрузке дашборда", "An error occurred while loading the dashboard"],
        "Davom etish": ["Продолжить", "Continue"],
        "Davom ettir. Asl vazifa: {}nAllaqachon bajarildi (QAYTA bajarmaslik): {}nFaqat qolgan ishni tugat.": ["Продолжай. Исходная задача: {}nУже выполнено (НЕ выполнять повторно): {}nЗаверши только оставшуюся работу.", "Continue. Original task: {}nAlready done (do NOT redo): {}nFinish only the remaining work."],
        "Davomat hisoboti": ["Отчёт о посещаемости", "Attendance report"],
        "Davomat qilish uchun vaqtincha qulfni ochishingiz mumkin.": ["Вы можете временно открыть замок, чтобы отметить посещаемость.", "You can temporarily unlock it to mark attendance."],
        "Davomat yuborilgan va muzlatilgan. Avval tahrirlash uchun oching.": ["Посещаемость отправлена и заморожена. Сначала откройте её для редактирования.", "Attendance has been sent and frozen. Unlock it for editing first."],
        "Davomatni Telegramga yuborish": ["Отправить посещаемость в Telegram", "Send attendance to Telegram"],
        "Davomatni Telegramga yuborish (asosiy bot orqali)": ["Отправить посещаемость в Telegram (через основного бота)", "Send attendance to Telegram (via the main bot)"],
        "Davomatni tahrirlab qayta yuborish faqat keyingi darsgacha{} mumkin.": ["Отредактировать и повторно отправить посещаемость можно только до следующего урока{}.", "You can edit and resend attendance only until the next lesson{}."],
        "Davomatni tahrirlab qayta yuborish faqat keyingi darsgacha{} mumkin. Keyingi dars boshlangach davomat to'liq muzlaydi va Tahrirlash tugmasi yo'qoladi.": ["Отредактировать и повторно отправить посещаемость можно только до следующего урока{}. После начала следующего урока посещаемость полностью замораживается, и кнопка «Редактировать» исчезает.", "You can edit and resend attendance only until the next lesson{}. Once the next lesson starts, attendance is fully frozen and the Edit button disappears."],
        "Diqqat! Tahrirlashni bosangiz Telegramdagi yuborilgan xabarlar o'chiriladi va davomat qayta tahrirlash uchun ochiladi.": ["Внимание! Если нажмёте «Редактировать», отправленные сообщения в Telegram будут удалены, а посещаемость откроется для повторного редактирования.\n\n", "Attention! If you press Edit, the sent Telegram messages will be deleted and attendance will be reopened for editing.\n\n"],
        "Diqqat! Tahrirlashni bosangiz Telegramdagi yuborilgan xabarlar o'chiriladi va davomat qayta tahrirlash uchun ochiladi.nn": ["Внимание! Если нажмёте «Редактировать», отправленные сообщения в Telegram будут удалены, а посещаемость откроется для повторного редактирования.nn", "Attention! If you press Edit, the sent Telegram messages will be deleted and attendance will be reopened for editing.nn"],
        "Diqqat! Zarar maqsad summasiga yetdi!": ["Внимание! Убыток достиг целевой суммы!", "Attention! The loss has reached the target amount!"],
        "Eski darslarni yangilashda xato": ["Ошибка при обновлении старых уроков", "Error updating old lessons"],
        "Excelga yuklash": ["Экспорт в Excel", "Export to Excel"],
        "F.I.SH majburiy!": ["Ф.И.О. обязательно!", "Full name is required!"],
        "Fa i tahrirlash": ["Редактировать предмет", "Edit subject"],
        "Fan nomi": ["Название предмета", "Subject name"],
        "Fanni tahrirlash": ["Редактировать предмет", "Edit subject"],
        "Faqat bitta kamera topildi": ["Найдена только одна камера", "Only one camera found"],
        "Faqat o'qituvchi belgilaydi": ["Отмечает только учитель", "Only the teacher marks it"],
        "Faqat rasm (JPEG, PNG, WEBP, GIF) va video (MP4, WEBM) yuklash mumkin!": ["Можно загружать только изображения (JPEG, PNG, WEBP, GIF) и видео (MP4, WEBM)!", "Only images (JPEG, PNG, WEBP, GIF) and videos (MP4, WEBM) can be uploaded!"],
        "Fayl hajmi 5 MB dan oshmasligi kerak!": ["Размер файла не должен превышать 5 MB!", "File size must not exceed 5 MB!"],
        "Fransuz tili": ["Французский язык", "French"],
        "GPT-OSS 120B (tavsiya)": ["GPT-OSS 120B (рекомендуется)", "GPT-OSS 120B (recommended)"],
        "GPT-OSS 20B (tez)": ["GPT-OSS 20B (быстрая)", "GPT-OSS 20B (fast)"],
        "Gemini (bepul):": ["Gemini (бесплатно):", "Gemini (free):"],
        "Grafik dizayn": ["Графический дизайн", "Graphic design"],
        "Grafik tayyorlanyapman...": ["Готовлю график...", "Preparing the chart..."],
        "Groq (bepul, tez):": ["Groq (бесплатно, быстро):", "Groq (free, fast):"],
        "Guruh ID odatda": ["ID группы обычно", "Group ID is usually"],
        "Guruh darsi (Guruhlar bo'limidan tahrirlanadi)": ["Групповой урок (редактируется в разделе «Группы»)", "Group lesson (edited in the Groups section)"],
        "Guruh haqida": ["О группе", "About the group"],
        "Guruh haqida qo'shimcha ma'lumot...": ["Дополнительная информация о группе...", "Additional information about the group..."],
        "Guruh nomi majburiy!": ["Название группы обязательно!", "Group name is required!"],
        "Guruh saqlandi, lekin bot ulanishda tarmoq xatosi!": ["Группа сохранена, но при подключении бота произошла сетевая ошибка!", "Group saved, but a network error occurred while connecting the bot!"],
        "Guruh saqlandi, lekin bot ulanmadi:": ["Группа сохранена, но бот не подключился:", "Group saved, but the bot did not connect:"],
        "Guruh saqlandi, lekin rasm yuklanmadi!": ["Группа сохранена, но изображение не загрузилось!", "Group saved, but the image did not upload!"],
        "Guruh yangilandi!": ["Группа обновлена!", "Group updated!"],
        "Guruh yaratildi!": ["Группа создана!", "Group created!"],
        "Guruh:": ["Группа:", "Group:"],
        "Guruhlar To'lishi": ["Заполненность групп", "Group occupancy"],
        "Guruhlaringiz yo'q": ["У вас нет групп", "You have no groups"],
        "Guruhni tahrirlash": ["Редактировать группу", "Edit group"],
        "Guruhsiz": ["Без группы", "No group"],
        "Ha, davom etish": ["Да, продолжить", "Yes, continue"],
        "Hali chatlar yo'q": ["Пока нет чатов", "No chats yet"],
        "Hali hech qanday ma'lumot qo'shilmagan": ["Пока не добавлено никаких данных", "No data has been added yet"],
        "Haqiqatan ham bu o'quvchini o'chirmoqchimisiz?": ["Вы действительно хотите удалить этого ученика?", "Are you sure you want to delete this student?"],
        "Haqiqatan ham bu xabarni o'chirmoqchimisiz?": ["Вы действительно хотите удалить это сообщение?", "Are you sure you want to delete this message?"],
        "Haqiqatan ham bu xodimni o'chirmoqchimisiz?": ["Вы действительно хотите удалить этого сотрудника?", "Are you sure you want to delete this employee?"],
        "Haqiqatan ham chiqmoqchimisiz?": ["Вы действительно хотите выйти?", "Are you sure you want to log out?"],
        "Haqiqatan ham chiqmoqchisiz?": ["Вы действительно хотите выйти?", "Are you sure you want to log out?"],
        "Haqiqatan ham tizimdan chiqmoqchimisiz?": ["Вы действительно хотите выйти из системы?", "Are you sure you want to log out of the system?"],
        "Hind rupiyasi": ["Индийская рупия", "Indian rupee"],
        "Hisobotlardan pul qo'shsangiz, shu yerda chiqadi": ["Если добавите деньги из отчётов, они появятся здесь", "If you add money from Reports, it will appear here"],
        "Holatni yuklab bo'lmadi": ["Не удалось загрузить состояние", "Could not load the status"],
        "Hozir": ["Сейчас", "Now"],
        "Hozircha dars kunlari yo'q": ["Пока нет дней уроков", "No lesson days yet"],
        "Hozircha fanlar mavjud emas": ["Пока нет предметов", "No subjects yet"],
        "Hozircha guruhlar yo'q": ["Пока нет групп", "No groups yet"],
        "Hozircha hech kim botga ulanmagan": ["Пока никто не подключён к боту", "No one is connected to the bot yet"],
        "Hozirgi holat:": ["Текущее состояние:", "Current status:"],
        "Hozirgi holat: Avtomatik (": ["Текущее состояние: Автоматически (", "Current status: Automatic ("],
        "ID noto'g'ri format! Misol: -1001234567890 yoki @kanal_nomi": ["Неверный формат ID! Пример: -1001234567890 или @название_канала", "Invalid ID format! Example: -1001234567890 or @channel_name"],
        "Ijro: {}": ["Выполнение: {}", "Execution: {}"],
        "Iltimos, yordam uchun raqamga qo'ng'iroq qiling.": ["Пожалуйста, позвоните по номеру за помощью.", "Please call the number for help."],
        "Invalid date": ["Неверная дата", "Invalid date"],
        "Izoh yozing...": ["Напишите комментарий...", "Write a comment..."],
        "Izoh:": ["Комментарий:", "Note:"],
        "Jami XP": ["Всего XP", "Total XP"],
        "Jami belgilangan:": ["Всего отмечено:", "Total marked:"],
        "Jami {} ta to'lanmagan to'lov:": ["Всего {} неоплаченных платежей:", "Total {} unpaid payments:"],
        "Joriy oy": ["Текущий месяц", "Current month"],
        "Jum": ["Пт", "Fri"],
        "Kalitni kiritib \"Modellarni yangilash\" bossangiz, mavjud modellar provayderdan olinadi.": ["Введите ключ и нажмите «Обновить модели», и доступные модели будут получены от провайдера.", "Enter the key and press \"Refresh models\", and the available models will be fetched from the provider."],
        "Kalitni nusxalab, shu yerdagi sozlamalarga joylashtiring": ["Скопируйте ключ и вставьте его в настройки здесь", "Copy the key and paste it into the settings here"],
        "Kalkulyator": ["Калькулятор", "Calculator"],
        "Kamera moduli yuklanmagan!": ["Модуль камеры не загружен!", "Camera module not loaded!"],
        "Kameraga ruxsat berilmadi yoki xatolik!": ["Нет разрешения на камеру или произошла ошибка!", "Camera permission was denied or an error occurred!"],
        "Kamerani almashtirib bo'lmadi": ["Не удалось переключить камеру", "Could not switch the camera"],
        "Kamida 6 ta belgi. Bo'sh qoldirsangiz parol o'zgarmaydi.": ["Минимум 6 символов. Если оставите пустым, пароль не изменится.", "At least 6 characters. Leave it empty and the password won't change."],
        "Kanal xabari:": ["Сообщение канала:", "Channel message:"],
        "Kanal yoki guruh ID kiritilishi shart!": ["Необходимо ввести ID канала или группы!", "Channel or group ID must be entered!"],
        "Kattalashtirish": ["Увеличить", "Zoom in"],
        "Kechikkan kun": ["Дней просрочки", "Days overdue"],
        "Keyingi dars boshlangach davomat to'liq muzlaydi va Tahrirlash tugmasi yo'qoladi.": ["После начала следующего урока посещаемость полностью замораживается, и кнопка «Редактировать» исчезает.", "Once the next lesson starts, attendance is fully frozen and the Edit button disappears."],
        "Keyingi darsgacha tahrirlash mumkin ({} gacha).": ["Можно редактировать до следующего урока (до {}).", "Can be edited until the next lesson (until {})."],
        "Kiberxavfsizlik": ["Кибербезопасность", "Cybersecurity"],
        "Kichraytirish": ["Уменьшить", "Zoom out"],
        "Kirish...": ["Вход...", "Logging in..."],
        "Kompyuter savodxonligi": ["Компьютерная грамотность", "Computer literacy"],
        "Koreya voni": ["Корейская вона", "Korean won"],
        "Koreys tili": ["Корейский язык", "Korean"],
        "Kun": ["День", "Day"],
        "Kunlik maosh:": ["Дневная зарплата:", "Daily salary:"],
        "Kunlik o'rtacha:": ["Среднее за день:", "Daily average:"],
        "Kunlik summa (so'm)": ["Дневная сумма (сум)", "Daily amount (so'm)"],
        "Kutilayotgan tushum": ["Ожидаемый доход", "Expected income"],
        "Login xatosi": ["Ошибка входа", "Login error"],
        "Logo orqa foni qanday bo'lishi kerak?": ["Каким должен быть фон логотипа?", "What should the logo background be?"],
        "Logo yuklashda xatolik!": ["Ошибка при загрузке логотипа!", "Error uploading the logo!"],
        "Logoni o'chirmoqchimisiz?": ["Хотите удалить логотип?", "Do you want to delete the logo?"],
        "Ma'lumot topilmadi": ["Данные не найдены", "Data not found"],
        "Ma'lumot yuklanmadi": ["Данные не загрузились", "Data did not load"],
        "Ma'lumotlar topilmadi": ["Данные не найдены", "No data found"],
        "Ma'lumotlarni yuklashda xatolik yuz berdi.": ["Произошла ошибка при загрузке данных.", "An error occurred while loading the data."],
        "Maqsad": ["Цель", "Goal"],
        "Menu": ["Меню", "Menu"],
        "Model": ["Модель", "Model"],
        "Muddat: {}": ["Срок: {}", "Deadline: {}"],
        "Muddati tugagan": ["Срок истёк", "Expired"],
        "Muzlatilgan yoki faol emas xodim/o'qituvchi uchun davomat belgilash mumkin emas!": ["Нельзя отмечать посещаемость для замороженного или неактивного сотрудника/учителя!", "Attendance cannot be marked for a frozen or inactive employee/teacher!"],
        "Narxi (so'm)": ["Цена (сум)", "Price (so'm)"],
        "Nemis tili": ["Немецкий язык", "German"],
        "Noto'g'ri server javobi": ["Неверный ответ сервера", "Invalid server response"],
        "O'chirildi!": ["Удалено!", "Deleted!"],
        "O'chirilmoqda...": ["Удаляется...", "Deleting..."],
        "O'chirish va tahrirlash": ["Удалить и редактировать", "Delete and edit"],
        "O'chirishda xatolik!": ["Ошибка при удалении!", "Error deleting!"],
        "O'qildi": ["Прочитано", "Read"],
        "O'qituvchi *": ["Учитель *", "Teacher *"],
        "O'qituvchi maoshlari mavjud emas": ["Нет выплат зарплат учителям", "No teacher salary payments"],
        "O'qituvchi paneli": ["Панель учителя", "Teacher panel"],
        "O'qituvchi qo'shish": ["Добавить учителя", "Add teacher"],
        "O'qituvchi tanlang": ["Выберите учителя", "Select a teacher"],
        "O'qituvchiga to'lov qilish": ["Выплатить учителю", "Pay the teacher"],
        "O'qituvchilar hisoboti": ["Отчёт по учителям", "Teachers report"],
        "O'qituvchini tahrirlash": ["Редактировать учителя", "Edit teacher"],
        "O'quvchi o'chirildi!": ["Ученик удалён!", "Student deleted!"],
        "O'quvchi to'lovlari mavjud emas": ["Платежи учеников отсутствуют", "No student payments"],
        "O'quvchi va parol yangilandi!": ["Ученик и пароль обновлены!", "Student and password updated!"],
        "O'quvchi yangilandi!": ["Ученик обновлён!", "Student updated!"],
        "O'quvchi yangilandi, lekin dars jadvalida xato:": ["Ученик обновлён, но в расписании занятий ошибка:", "Student updated, but there is an error in the lesson schedule:"],
        "O'quvchi:": ["Ученик:", "Student:"],
        "O'quvchilar hisoboti": ["Отчёт по ученикам", "Students report"],
        "O'quvchilar yo'q": ["Нет учеников", "No students"],
        "O'rnatilmoqda...": ["Устанавливается...", "Installing..."],
        "O'rtacha": ["Среднее", "Average"],
        "O'zbek": ["Узбекский", "Uzbek"],
        "Ochiq qarz:": ["Открытый долг:", "Outstanding debt:"],
        "Ochish / yopish": ["Открыть / закрыть", "Open / close"],
        "Ogohlantirish:": ["Предупреждение:", "Warning:"],
        "Old": ["Передняя", "Front"],
        "Old kamera topilmadi": ["Передняя камера не найдена", "Front camera not found"],
        "Olib tashlash": ["Удалить", "Remove"],
        "Olingan rasm": ["Снятое фото", "Captured photo"],
        "OpenAI kalit: platform.openai.com → API keys. Rasm generatsiya ham ishlaydi.": ["Ключ OpenAI: platform.openai.com → API keys. Генерация изображений тоже работает.", "OpenAI key: platform.openai.com → API keys. Image generation also works."],
        "Oq fon": ["Белый фон", "White background"],
        "Orqa": ["Задняя", "Rear"],
        "Orqa kamera topilmadi": ["Задняя камера не найдена", "Rear camera not found"],
        "Oxirgi 30 kunda:": ["За последние 30 дней:", "In the last 30 days:"],
        "Oxirgi 7 kun": ["Последние 7 дней", "Last 7 days"],
        "Oylik maosh:": ["Ежемесячная зарплата:", "Monthly salary:"],
        "Oylik summa (so'm)": ["Ежемесячная сумма (сум)", "Monthly amount (so'm)"],
        "Oylik taxminiy (30 kun)": ["Примерно в месяц (30 дней)", "Estimated monthly (30 days)"],
        "Parol *": ["Пароль *", "Password *"],
        "Parol kamida 6 ta belgidan iborat bo'lishi kerak!": ["Пароль должен состоять минимум из 6 символов!", "Password must be at least 6 characters long!"],
        "Parolni o'zgartirish (ixtiyoriy)": ["Изменить пароль (необязательно)", "Change password (optional)"],
        "Parolni almashtirish": ["Сменить пароль", "Change password"],
        "Joriy parol": ["Текущий пароль", "Current password"],
        "Yangi parol": ["Новый пароль", "New password"],
        "Yangi parolni tasdiqlash": ["Подтверждение нового пароля", "Confirm new password"],
        "Yangi parol (kamida 8 belgi)": ["Новый пароль (минимум 8 символов)", "New password (at least 8 characters)"],
        "Yangi parolni qayta kiriting": ["Введите новый пароль ещё раз", "Re-enter the new password"],
        "Yangi parol kamida 8 ta belgi bo'lishi kerak. Almashtirgandan keyin boshqa qurilmalardagi sessiyalar tugatiladi.": ["Новый пароль должен быть не короче 8 символов. После смены сессии на других устройствах будут завершены.", "The new password must be at least 8 characters. Sessions on other devices will be ended after the change."],
        "Barcha maydonlarni to'ldiring!": ["Заполните все поля!", "Fill in all fields!"],
        "Yangi parol kamida 8 ta belgidan iborat bo'lishi kerak!": ["Новый пароль должен состоять минимум из 8 символов!", "The new password must be at least 8 characters long!"],
        "Yangi parollar bir xil emas!": ["Новые пароли не совпадают!", "The new passwords do not match!"],
        "Yangi parol joriy paroldan farq qilishi kerak!": ["Новый пароль должен отличаться от текущего!", "The new password must differ from the current one!"],
        "Parol almashtirildi! Boshqa qurilmalardagi sessiyalar tugatildi.": ["Пароль изменён! Сессии на других устройствах завершены.", "Password changed! Sessions on other devices have been ended."],
        "Joriy parol noto'g'ri!": ["Текущий пароль неверный!", "The current password is incorrect!"],
        "Profil narxi:": ["Цена профиля:", "Profile price:"],
        "Profil narxi: {}": ["Цена профиля: {}", "Profile price: {}"],
        "Profil narxidan": ["От цены профиля", "From the profile price"],
        "Profil narxiga to'liq mos": ["Полностью соответствует цене профиля", "Exactly matches the profile price"],
        "Profil rasmini o'zgartirish": ["Изменить фото профиля", "Change profile picture"],
        "Qachon to'lov qilinsin? (Sana, Oy, Yil va Vaqt)": ["Когда произвести оплату? (Дата, месяц, год и время)", "When should the payment be made? (Date, Month, Year and Time)"],
        "Qarz Miqdori": ["Сумма долга", "Debt Amount"],
        "Qarz to'lovi (": ["Оплата долга (", "Debt payment ("],
        "Qarz to'lovi haqida izoh...": ["Комментарий к оплате долга...", "Comment about the debt payment..."],
        "Qarzlar soni": ["Количество долгов", "Number of debts"],
        "Qaysi til ekanligini tanlang!": ["Выберите, какой это язык!", "Select which language this is!"],
        "Qayta olish": ["Снять заново", "Retake"],
        "Qayta urinish": ["Повторить попытку", "Try again"],
        "Qayta yuborish": ["Отправить повторно", "Resend"],
        "Qayta yuborishdan oldin Telegram guruhda xabar kelganini tekshiring (takror ketmasligi uchun).": ["Перед повторной отправкой проверьте, пришло ли сообщение в группу Telegram (чтобы не отправить дубликат).", "Before resending, check whether the message arrived in the Telegram group (to avoid duplicates)."],
        "Qidiruvga mos boshqa to'lov yo'q": ["Других платежей, соответствующих поиску, нет", "No other payments match the search"],
        "Qismiy xatolik": ["Частичная ошибка", "Partial error"],
        "Qo'shimcha:": ["Дополнительно:", "Additional:"],
        "Qoldi:": ["Осталось:", "Remaining:"],
        "Qoldirilgan darslar ko'p!": ["Много пропущенных занятий!", "Too many missed lessons!"],
        "Qolgan kun": ["Осталось дней", "Days left"],
        "Qolgan qarz:": ["Оставшийся долг:", "Remaining debt:"],
        "Qurilmalar topilmadi": ["Устройства не найдены", "No devices found"],
        "Radius 10 dan 5000 metrgacha bo'lishi kerak!": ["Радиус должен быть от 10 до 5000 метров!", "Radius must be between 10 and 5000 meters!"],
        "Rasm tayyor": ["Изображение готово", "Image ready"],
        "Rasm, GIF yoki video (5 MB, 20 son.)": ["Изображение, GIF или видео (5 МБ, 20 сек.)", "Image, GIF or video (5 MB, 20 sec.)"],
        "Istalgan o'lcham • 5 MB gacha • Rasm, GIF, Video (20 sek)": ["Любой размер • до 5 МБ • Изображение, GIF, видео (20 сек)", "Any size • up to 5 MB • Image, GIF, Video (20 sec)"],
        "Rasm, GIF, Video (20 sek) • 5 MB gacha": ["Изображение, GIF, видео (20 сек) • до 5 МБ", "Image, GIF, Video (20 sec) • up to 5 MB"],
        "Rasmga olish": ["Сфотографировать", "Take a photo"],
        "Rasmni ishlatish": ["Использовать фото", "Use photo"],
        "Rasmni moslashtirish": ["Настроить фото", "Adjust photo"],
        "Logoni o'zgartirish": ["Изменить логотип", "Change logo"],
        "Logoni moslashtirish": ["Настроить логотип", "Adjust logo"],
        "Logoni sudrab, kattalashtirib": ["Перетащите и увеличьте логотип, чтобы", "Drag and zoom the logo so"],
        "kvadrat ichiga": ["он оказался внутри квадрата", "it is inside the square"],
        "moslang. Tashqarisi kesib tashlanadi.": [". Всё за пределами будет обрезано.", ". Anything outside will be cropped out."],
        "Rasmni sudrab, kattalashtirib": ["Перетащите и увеличьте фото, чтобы", "Drag and zoom the photo so"],
        "yuzni doira ichiga": ["лицо оказалось внутри круга", "the face is inside the circle"],
        "moslang. Doiradan tashqarisi kesib tashlanadi.": [". Всё за пределами круга будет обрезано.", ". Anything outside the circle will be cropped out."],
        "Tayyorlanmoqda...": ["Подготовка...", "Preparing..."],
        "Rasmni doira ichiga moslang": ["Расположите фото внутри круга", "Position the photo inside the circle"],
        "Kesish vositasi yuklanmadi, internetni tekshirib qayta urining!": ["Не удалось загрузить инструмент обрезки, проверьте интернет и попробуйте снова!", "The crop tool failed to load, check your internet and try again!"],
        "Rasmni o'qib bo'lmadi!": ["Не удалось прочитать изображение!", "Could not read the image!"],
        "Bu fayl haqiqiy rasm emas!": ["Этот файл не является настоящим изображением!", "This file is not a real image!"],
        "Kesiladigan rasm": ["Обрезаемое изображение", "Image to crop"],
        "Yopish": ["Закрыть", "Close"],
        "Rasmni sudrab yoki pastdagi slayder orqali kattalashtirib,": ["Перетащите изображение или увеличьте его с помощью ползунка ниже,", "Drag the image or zoom in using the slider below,"],
        "Reja: {}": ["План: {}", "Plan: {}"],
        "Rejalashtirilgan sana va vaqtni kiriting.": ["Введите запланированную дату и время.", "Enter the scheduled date and time."],
        "Ro'yxat kalitingiz bilan provayderdan olindi (": ["Список получен от провайдера с вашим ключом (", "The list was retrieved from the provider using your key ("],
        "Rossiya rubli": ["Российский рубль", "Russian ruble"],
        "Rus tili": ["Русский язык", "Russian"],
        "Sabab yozing...": ["Напишите причину...", "Write a reason..."],
        "Sababni kiriting": ["Введите причину", "Enter a reason"],
        "Sababni yozing...": ["Напишите причину...", "Write the reason..."],
        "Saqlangan — yangilash uchun yangi toke i kiriting": ["Сохранено — введите новый токен для обновления", "Saved — enter a new token to update"],
        "Saqlangan — yangilash uchun yangi tokenni kiriting": ["Сохранено — введите новый токен для обновления", "Saved — enter a new token to update"],
        "Server JSON emas javob qaytardi: {}": ["Сервер вернул ответ не в формате JSON: {}", "The server returned a non-JSON response: {}"],
        "Server xatosi:": ["Ошибка сервера:", "Server error:"],
        "Serverga ulanib bo'lmadi": ["Не удалось подключиться к серверу", "Could not connect to the server"],
        "Sessiya tugatildi!": ["Сессия завершена!", "Session ended!"],
        "Shaffof": ["Прозрачный", "Transparent"],
        "Shaxsiy xabarlar:": ["Личные сообщения:", "Personal messages:"],
        "Shaxsiy: {} yuborildi{}": ["Лично: {} отправлено{}", "Personal: {} sent{}"],
        "Sizga yuborilgan xabarlar shu yerda ko'rinadi": ["Сообщения, отправленные вам, будут отображаться здесь", "Messages sent to you will appear here"],
        "Sof foyda": ["Чистая прибыль", "Net profit"],
        "Statistikani ko'rish uchun iltimos,": ["Чтобы посмотреть статистику, пожалуйста,", "To view statistics, please,"],
        "Summa (so'm) {}": ["Сумма (сум) {}", "Amount (so'm) {}"],
        "Summa 1 dan {} gacha bo'lishi kerak!": ["Сумма должна быть от 1 до {}!", "The amount must be between 1 and {}!"],
        "Ta'rif": ["Описание", "Description"],
        "Tahrirlangan": ["Отредактировано", "Edited"],
        "Tanlangan profil uchun to'lov narxi/maosh kiritilmagan!": ["Для выбранного профиля не указана цена оплаты/зарплата!", "No payment price/salary has been entered for the selected profile!"],
        "Tarix bo'sh": ["История пуста", "History is empty"],
        "Tarmoq xatosi! Iltimos, sahifani yangilang.": ["Ошибка сети! Пожалуйста, обновите страницу.", "Network error! Please refresh the page."],
        "Tekshirilmagan": ["Не проверено", "Not verified"],
        "Telegram 48 soatdan eski xabarlarni o'chirishga ruxsat bermasligi mumkin. Bunday holatda xabar o'chirilmaydi, lekin davomat qayta tahrirlanadi.": ["Telegram может не разрешить удаление сообщений старше 48 часов. В таком случае сообщение не будет удалено, но посещаемость можно будет отредактировать заново.", "Telegram may not allow deleting messages older than 48 hours. In that case, the message will not be deleted, but attendance can be edited again."],
        "Telegram Bot": ["Telegram-бот", "Telegram Bot"],
        "Telegram maydonlari tozalandi!": ["Поля Telegram очищены!", "Telegram fields cleared!"],
        "Telegram sozlamalari o'chirildi!": ["Настройки Telegram удалены!", "Telegram settings deleted!"],
        "Telegram sozlamalarini o'chirmoqchimisiz? Bu guruh uchun bot, kanal/guruh va webhook o'chiriladi.": ["Вы хотите удалить настройки Telegram?\n\nДля этой группы будут удалены бот, канал/группа и webhook.", "Do you want to delete the Telegram settings?\n\nThe bot, cha\n\nel/group and webhook for this group will be deleted."],
        "Telegram sozlamalarini o'chirmoqchimisiz?nnBu guruh uchun bot, kanal/guruh va webhook o'chiriladi.": ["Вы хотите удалить настройки Telegram?nnДля этой группы будут удалены бот, канал/группа и webhook.", "Do you want to delete the Telegram settings?nnThe bot, channel/group and webhook for this group will be deleted."],
        "Telegramga yuborish": ["Отправить в Telegram", "Send to Telegram"],
        "Telegramga yuborishda xatolik!": ["Ошибка при отправке в Telegram!", "Error sending to Telegram!"],
        "Test": ["Тест", "Test"],
        "Test muvaffaqiyatsiz!": ["Тест не пройден!", "Test failed!"],
        "To'lanishi kerak:": ["К оплате:", "Amount due:"],
        "To'lanmoqda...": ["Оплачивается...", "Paying..."],
        "To'liq emas": ["Неполный", "Incomplete"],
        "To'liq summa qo'yildi: {}": ["Установлена полная сумма: {}", "Full amount set: {}"],
        "To'liq summa!": ["Полная сумма!", "Full amount!"],
        "To'lov \"✅ To'langan\" holatida saqlansa, eng eski qarzdan boshlab avtomatik yopiladi.": ["Если платёж сохранён в статусе \"✅ Оплачено\", он автоматически закроется, начиная с самого старого долга.", "If the payment is saved with the \"✅ Paid\" status, it will automatically be applied starting from the oldest debt."],
        "To'lov Usullari Kesimi": ["Разбивка по способам оплаты", "Breakdown by Payment Methods"],
        "To'lov haqida izoh...": ["Комментарий к платежу...", "Comment about the payment..."],
        "To'lov muvaffaqiyatli saqlandi!": ["Платёж успешно сохранён!", "Payment saved successfully!"],
        "To'lov rejasi va hisoblash vaqti": ["План оплаты и время расчёта", "Payment plan and calculation time"],
        "To'lov sozlamalari": ["Настройки оплаты", "Payment settings"],
        "To'lov summasi (so'm)": ["Сумма оплаты (сум)", "Payment amount (so'm)"],
        "To'lov summasini kiriting (0 dan katta bo'lishi kerak) — aks holda qarz/taymer ishlamaydi!": ["Введите сумму оплаты (должна быть больше 0) — иначе долг/таймер не будут работать!", "Enter the payment amount (it must be greater than 0) — otherwise the debt/timer will not work!"],
        "To'lov turi *": ["Тип оплаты *", "Payment type *"],
        "To'lovlar mavjud emas": ["Платежи отсутствуют", "No payments"],
        "To'lovlarni yuklab bo'lmadi": ["Не удалось загрузить платежи", "Could not load payments"],
        "To'lovni tahrirlash": ["Редактировать платёж", "Edit payment"],
        "To'xtatildi": ["Остановлено", "Stopped"],
        "Topilmadi": ["Не найдено", "Not found"],
        "Tugagan": ["Завершено", "Finished"],
        "Tugash": ["Окончание", "End"],
        "Tugash vaqti": ["Время окончания", "End time"],
        "Turi:": ["Тип:", "Type:"],
        "Turk lirasi": ["Турецкая лира", "Turkish lira"],
        "Turk tili": ["Турецкий язык", "Turkish"],
        "Tushunarli": ["Понятно", "Got it"],
        "Ulangan": ["Подключено", "Connected"],
        "Ulanish uzildi!": ["Подключение отключено!", "Connection disconnected!"],
        "Ulanishni uzish": ["Отключить", "Disconnect"],
        "Ulanmagan": ["Не подключено", "Not connected"],
        "Ustoz": ["Наставник", "Mentor"],
        "Ustoz yo'q": ["Нет учителя", "No teacher"],
        "Vaqt:": ["Время:", "Time:"],
        "Video maksimal 20 sekund bo'lishi kerak!": ["Видео должно быть не длиннее 20 секунд!", "The video must be no longer than 20 seconds!"],
        "Xabar": ["Сообщение", "Message"],
        "Xabar o'chirildi!": ["Сообщение удалено!", "Message deleted!"],
        "Xabar o'qilgan deb belgilandi!": ["Сообщение отмечено как прочитанное!", "Message marked as read!"],
        "Xabar tafsiloti": ["Детали сообщения", "Message details"],
        "Xabarlar o'chiriladi va davomat qayta tahrirlanadi. Keyin": ["Сообщения будут удалены, а посещаемость можно будет отредактировать заново. Затем", "Messages will be deleted and attendance can be edited again. Then"],
        "Xabarlar o'chirilmoqda...": ["Сообщения удаляются...", "Deleting messages..."],
        "Xabarlar yuklanmadi": ["Сообщения не загружены", "Messages failed to load"],
        "Xabarlarni o'chirish": ["Удалить сообщения", "Delete messages"],
        "Xabarni o'chirishda xatolik!": ["Ошибка при удалении сообщения!", "Error deleting the message!"],
        "Xato": ["Ошибка", "Error"],
        "Xitoy tili": ["Китайский язык", "Chinese"],
        "Xitoy yuani": ["Китайский юань", "Chinese yuan"],
        "Xodim haqida qisqacha ma'lumot, vazifalari...": ["Краткая информация о сотруднике, его обязанности...", "Brief information about the staff member and their duties..."],
        "Xodim to'lovini tahrirlash": ["Редактировать оплату сотрудника", "Edit staff payment"],
        "Xodim:": ["Сотрудник:", "Staff member:"],
        "Xodimga to'lov qilish": ["Выплатить сотруднику", "Pay the staff member"],
        "Xodimlar topilmadi": ["Сотрудники не найдены", "No staff found"],
        "Xodimni tahrirlash": ["Редактировать сотрудника", "Edit staff member"],
        "Xona": ["Комната", "Room"],
        "Yangi parol (ixtiyoriy)": ["Новый пароль (необязательно)", "New password (optional)"],
        "Yangi summa (so'm):": ["Новая сумма (сум):", "New amount (so'm):"],
        "Yapon iyenasi": ["Японская иена", "Japanese yen"],
        "Yapon tili": ["Японский язык", "Japanese"],
        "Yevro": ["Евро", "Euro"],
        "Yillik maosh:": ["Годовая зарплата:", "Annual salary:"],
        "Yo'nalishni tanlang!": ["Выберите направление!", "Select a direction!"],
        "Yuborilgan": ["Отправлено", "Sent"],
        "Yuborilmagan": ["Не отправлено", "Not sent"],
        "Yuborish uchun ma'lumot yo'q!": ["Нет данных для отправки!", "No data to send!"],
        "Yuklab olish": ["Скачать", "Download"],
        "Yuzingizni doiraga to'g'rilang": ["Расположите лицо в круге", "Position your face within the circle"],
        "Zarar (maoshlar)": ["Убыток (зарплаты)", "Loss (salaries)"],
        "davomati endi shu bot orqali yuboriladi.": ["посещаемость теперь будет отправляться через этого бота.", "attendance will now be sent via this bot."],
        "ichida yig'iladi —": ["собирается внутри —", "is collected within —"],
        "kun {} soat {} daqiqa {} soniya": ["дней {} часов {} минут {} секунд", "days {} hours {} minutes {} seconds"],
        "kungi davomat xabarlarini o'chirmoqchimisiz?": ["удалить сообщения о посещаемости за день?", "delete the attendance messages for that day?"],
        "kuni davomat mavjud emas": ["нет посещаемости за день", "no attendance for that day"],
        "mumkin bo'ladi.": ["будет возможно.", "will be possible."],
        "nQayta yuborishdan oldin Telegram guruhda xabar kelganini tekshiring (takror ketmasligi uchun).": ["nПеред повторной отправкой проверьте, пришло ли сообщение в группу Telegram (чтобы не отправить дубликат).", "nBefore resending, check whether the message arrived in the Telegram group (to avoid duplicates)."],
        "nn💡 Endi \"Webhook o'rnatish\" tugmasini bosing!": ["nn��� Теперь нажмите кнопку «Установить Webhook»!", "nn��� Now press the \"Set Webhook\" button!"],
        "nn📞 Raqamga qo'ng'iroq qilmoqchimisiz?": ["nn📞 Хотите позвонить по номеру?", "nn📞 Do you want to call the number?"],
        "n⏳ Qolgan vaqt: {}.": ["n⏳ Оставшееся время: {}.", "n⏳ Time remaining: {}."],
        "n⏳ Tahrirlash uchun qolgan vaqt: {}.": ["n⏳ Время, оставшееся для редактирования: {}.", "n⏳ Time remaining for editing: {}."],
        "n👥 O'quvchilar: {} yuborildi": ["n👥 Ученики: {} отправлено", "n👥 Students: {} sent"],
        "n👨‍🏫 O'qituvchi: {}": ["n👨‍🏫 Учитель: {}", "n👨‍🏫 Teacher: {}"],
        "n📢 Kanal/guruh: {}": ["n📢 Канал/группа: {}", "n📢 Channel/group: {}"],
        "n🔒 Davomat muzlatildi.": ["n🔒 Посещаемость заморожена.", "n🔒 Attendance frozen."],
        "o'chirildi.": ["удалено.", "deleted."],
        "qayta yuborishingiz": ["повторно отправить", "resend"],
        "qismini tanlang.": ["выберите часть.", "select the part."],
        "soniya)": ["секунд)", "seconds)"],
        "ta model topildi, ro'yxatdan tanlang.": ["моделей найдено, выберите из списка.", "models found, select from the list."],
        "ta qarz:": ["долгов:", "debts:"],
        "ta to'lanmagan qarz mavjud": ["неоплаченных долгов", "unpaid debts"],
        "ta to'lanmagan)": ["неоплаченных)", "unpaid)"],
        "ta yangi xabar keldi!": ["новых сообщений пришло!", "new messages arrived!"],
        "{} Ishga tushgan vaqt": ["{} Время начала работы", "{} Start time"],
        "{} Kalit kiritish": ["{} Ввод ключа", "{} Enter key"],
        "{} Ochilmoqda...": ["{} Открывается...", "{} Opening..."],
        "{} Sababni kiriting": ["{} Введите причину", "{} Enter a reason"],
        "{} Saqlandi!": ["{} Сохранено!", "{} Saved!"],
        "{} Saqlangan": ["{} Сохранено", "{} Saved"],
        "{} Yuborilmoqda...": ["{} Отправляется...", "{} Sending..."],
        "{} kam": ["{} меньше", "{} less"],
        "{} kun {} soat": ["{} дн. {} ч.", "{} days {} hours"],
        "{} kun {} soat {} daqiqa {} soniya": ["{} дн. {} ч. {} мин. {} сек.", "{} days {} hours {} minutes {} seconds"],
        "{} profilida narx/maosh belgilanmagan. {}": ["В профиле {} не указана цена/зарплата. {}", "No price/salary is set in {}'s profile. {}"],
        "{} soat {} daqiqa": ["{} ч. {} мин.", "{} hours {} minutes"],
        "{} ta kishi belgilanmagan. Baribir yuborishni xohlaysizmi?": ["{} человек не отмечено. Всё равно отправить?", "{} people are not marked. Send anyway?"],
        "{} ta o'quvchi belgilanmagan. Baribir Telegramga yuborishni xohlaysizmi?": ["{} учеников не отмечено. Всё равно отправить в Telegram?", "{} students are not marked. Send to Telegram anyway?"],
        "{} ta tanlandi": ["Выбрано: {}", "{} selected"],
        "{} ta vaqt": ["{} временных слотов", "{} time slots"],
        "{} uchun to'langan:": ["Оплачено за {}:", "Paid for {}:"],
        "{} — sahifani yangilang": ["{} — обновите страницу", "{} — refresh the page"],
        "{} 📞 Raqamga qo'ng'iroq qilmoqchimisiz? {}": ["{}\n\n📞 Позвонить по номеру? {}", "{}\n\n📞 Call this number? {}"],
        "{}nn📞 Raqamga qo'ng'iroq qilmoqchimisiz? {}": ["{}nn📞 Позвонить по номеру? {}", "{}nn📞 Call this number? {}"],
        "{}n{} · {}n🔒 Davomat muzlatildi. {}": ["{}n{} · {}n🔒 Посещаемость заморожена. {}", "{}n{} · {}n🔒 Attendance is frozen. {}"],
        "| Qoldiq:": ["| Остаток:", "| Remaining:"],
        "— 🔴 {} ta qarz ({})": ["— 🔴 долгов: {} ({})", "— 🔴 {} debts ({})"],
        "• To'langan:": ["• Оплачено:", "• Paid:"],
        "⏰ Vaqt: {} - {}": ["⏰ Время: {} - {}\n\n", "⏰ Time: {} - {}\n\n"],
        "⏰ Vaqt: {} - {}nn": ["⏰ Время: {} - {}nn", "⏰ Time: {} - {}nn"],
        "♻️ {} ta allaqachon o'chirilgan": ["♻️ Уже удалено: {}", "♻️ {} already deleted"],
        "⚠️ Haqiqatan ham hisobingizni o'chirmoqchimisiz?": ["⚠️ Вы действительно хотите удалить свой аккаунт?", "⚠️ Are you sure you want to delete your account?"],
        "⚠️ Obuna muddati tugagan! Xizmat uzilmasligi uchun obunani yangilang.": ["⚠️ Срок подписки истёк! Продлите подписку, чтобы услуга не прерывалась.", "⚠️ Your subscription has expired! Renew it to avoid service interruption."],
        "⚠️ Obuna tugashiga {} kun {} soat qoldi! Uzilish bo'lmasligi uchun oldindan yangilab qo'ying.": ["⚠️ До окончания подписки осталось {} дн. {} ч.! Продлите заранее, чтобы не было перерыва.", "⚠️ Your subscription expires in {} days {} hours! Renew in advance to avoid interruption."],
        "⚠️ Sozlamalar saqlandi, lekin: {}": ["⚠️ Настройки сохранены, но:\n\n{}", "⚠️ Settings saved, but:\n\n{}"],
        "⚠️ Sozlamalar saqlandi, lekin:nn{}": ["⚠️ Настройки сохранены, но:\n\n{}", "⚠️ Settings saved, but:\n\n{}"],
        "⚠️ Tahrirlash uchun quyidagi xabarlar Telegramdan o'chiriladi:": ["⚠️ Для редактирования следующие сообщения будут удалены из Telegram:\n\n", "⚠️ To edit, the following messages will be deleted from Telegram:\n\n"],
        "⚠️ Tahrirlash uchun quyidagi xabarlar Telegramdan o'chiriladi:nn": ["⚠️ Для редактирования следующие сообщения будут удалены из Telegram:nn", "⚠️ To edit, the following messages will be deleted from Telegram:nn"],
        "⚠️ Telegram kanaldagi va o'quvchilardagi xabarlar ham o'chiriladi.": ["⚠️ Сообщения в Telegram-канале и у учеников также будут удалены.", "⚠️ Messages in the Telegram channel and sent to students will also be deleted."],
        "⚠️ Webhook noto'g'ri URL bilan o'rnatilgan": ["⚠️ Webhook установлен с неправильным URL", "⚠️ Webhook is set up with the wrong URL"],
        "⚠️ Webhook noto'g'ri o'rnatilgan!": ["⚠️ Webhook установлен неправильно!", "⚠️ Webhook is set up incorrectly!"],
        "⚠️ Webhook o'rnatilmagan": ["⚠️ Webhook не установлен", "⚠️ Webhook is not set up"],
        "⚠️ Webhook o'rnatilmagan!": ["⚠️ Webhook не установлен!", "⚠️ Webhook is not set up!"],
        "⚠️ {} ta o'chirilmadi": ["⚠️ Не удалено: {}", "⚠️ {} could not be deleted"],
        "⛔ Bu amal qaytarib bo'lmaydi! Barcha ma'lumotlaringiz o'chib ketadi. Davom etmoqchimisiz?": ["⛔ Это действие нельзя отменить! Все ваши данные будут удалены. Продолжить?", "⛔ This action cannot be undone! All your data will be deleted. Continue?"],
        "✅ Bot ulandi! Kanal ID kiritilmadi (ixtiyoriy).": ["✅ Бот подключён! ID канала не указан (необязательно).\n\n", "✅ Bot co\n\nected! No cha\n\nel ID entered (optional).\n\n"],
        "✅ Bot ulandi! Kanal ID kiritilmadi (ixtiyoriy).nn": ["✅ Бот подключён! ID канала не указан (необязательно).nn", "✅ Bot connected! No channel ID entered (optional).nn"],
        "✅ Bot va chat tekshirildi! Endi guruhni saqlang.": ["✅ Бот и чат проверены! Теперь сохраните группу.", "✅ Bot and chat verified! Now save the group."],
        "✅ Brend nomi saqlandi!": ["✅ Название бренда сохранено!", "✅ Brand name saved!"],
        "✅ Guruh saqlandi va bot ulandi! Webhook o'rnatildi.": ["✅ Группа сохранена и бот подключён! Webhook установлен.", "✅ Group saved and bot connected! Webhook set up."],
        "✅ Hisobingiz muvaffaqiyatli o'chirildi!": ["✅ Ваш аккаунт успешно удалён!", "✅ Your account has been deleted successfully!"],
        "✅ Logo muvaffaqiyatli yuklandi!": ["✅ Логотип успешно загружен!", "✅ Logo uploaded successfully!"],
        "✅ Logo o'chirildi!": ["✅ Логотип удалён!", "✅ Logo deleted!"],
        "✅ Muvaffaqiyatli ulandi!n🔗 Webhook o'rnatildi!": ["✅ Успешно подключено!n🔗 Webhook установлен!", "✅ Connected successfully!n🔗 Webhook set up!"],
        "✅ Profil muvaffaqiyatli yangilandi!": ["✅ Профиль успешно обновлён!", "✅ Profile updated successfully!"],
        "✅ Sozlamalar o'chirildi!": ["✅ Настройки удалены!", "✅ Settings deleted!"],
        "✅ Sozlamalar saqlandi va kanal tekshirildi!": ["✅ Настройки сохранены и канал проверен!\n\n", "✅ Settings saved and cha\n\nel verified!\n\n"],
        "✅ Sozlamalar saqlandi va kanal tekshirildi!nn": ["✅ Настройки сохранены и канал проверен!nn", "✅ Settings saved and channel verified!nn"],
        "✅ Tahrirlash uchun ochildi!": ["✅ Открыто для редактирования!\n\n", "✅ Opened for editing!\n\n"],
        "✅ Tahrirlash uchun ochildi! Endi o'zgartirishingiz mumkin.": ["✅ Открыто для редактирования! Теперь вы можете вносить изменения.", "✅ Opened for editing! You can now make changes."],
        "✅ Tahrirlash uchun ochildi! Telegramdagi xabarlar o'chirildi.": ["✅ Открыто для редактирования! Сообщения в Telegram удалены.", "✅ Opened for editing! Telegram messages deleted."],
        "✅ Tahrirlash uchun ochildi!nn": ["✅ Открыто для редактирования!nn", "✅ Opened for editing!nn"],
        "✅ Tekshirildi! Bot: @{}n💬 Chat: {} (bot admin)nGuruhni saqlasangiz bot avtomatik ulanadi.": ["✅ Проверено! Бот: @{}n💬 Чат: {} (бот — администратор)nЕсли сохраните группу, бот подключится автоматически.", "✅ Verified! Bot: @{}n💬 Chat: {} (bot is admin)nWhen you save the group, the bot will connect automatically."],
        "✅ Telegram sozlamalari saqlandi!nWebhook o'rnatildi!": ["✅ Настройки Telegram сохранены!nWebhook установлен!", "✅ Telegram settings saved!nWebhook set up!"],
        "✅ Test xabar yuborildi!": ["✅ Тестовое сообщение отправлено!", "✅ Test message sent!"],
        "✅ Webhook muvaffaqiyatli o'rnatildi!": ["✅ Webhook успешно установлен!", "✅ Webhook set up successfully!"],
        "✅ Webhook to'g'ri o'rnatilgan": ["✅ Webhook установлен правильно", "✅ Webhook is set up correctly"],
        "✅ Xabar o'chirildi!": ["✅ Сообщение удалено!", "✅ Message deleted!"],
        "✅ Xabar qayta yuborildi!": ["✅ Сообщение отправлено повторно!", "✅ Message resent!"],
        "✉️ Yuborgan:": ["✉️ Отправитель:", "✉️ Sent by:"],
        "❌ Bot Token kiritilishi shart!": ["❌ Необходимо указать токен бота!", "❌ Bot token is required!"],
        "❌ Brend nomini kiriting!": ["❌ Введите название бренда!", "❌ Enter the brand name!"],
        "❌ Kanal ID noto'g'ri format! 📌 Misol: -1001234567890 yoki @kanal_nomi": ["❌ Неверный формат ID канала!\n\n📌 Пример: -1001234567890 или @название_канала", "❌ Invalid cha\n\nel ID format!\n\n📌 Example: -1001234567890 or @cha\n\nel_name"],
        "❌ Kanal ID noto'g'ri format!nn📌 Misol: -1001234567890 yoki @kanal_nomi": ["❌ Неверный формат ID канала!nn📌 Пример: -1001234567890 или @название_канала", "❌ Invalid channel ID format!nn📌 Example: -1001234567890 or @channel_name"],
        "❌ Maksimal 18 ta belgi!": ["❌ Максимум 18 символов!", "❌ Maximum 18 characters!"],
        "❌ Parol kiritilmadi!": ["❌ Пароль не введён!", "❌ Password not entered!"],
        "❌ Parol noto'g'ri!": ["❌ Неверный пароль!", "❌ Incorrect password!"],
        "❌ Xatolik:": ["❌ Ошибка:", "❌ Error:"],
        "❌ {}: Sabab yozilishi shart!": ["❌ {}: причина обязательна!", "❌ {}: a reason is required!"],
        "👥 O'quvchilar:": ["👥 Ученики:", "👥 Students:"],
        "👥 O'quvchilarning shaxsiy xabarlarin": ["👥 Личные сообщения учениковn", "👥 Students' personal messagesn"],
        "👥 {} ta o'quvchi xabari o'chirildi": ["👥 Удалено сообщений учеников: {}", "👥 {} student messages deleted"],
        "👨‍🏫 O'qituvchi xabari o'chirildi": ["👨‍🏫 Сообщение учителя удалено", "👨‍🏫 Teacher's message deleted"],
        "👨‍🏫 O'qituvchi:": ["👨‍🏫 Учитель:", "👨‍🏫 Teacher:"],
        "👨‍🏫 O'qituvchining shaxsiy xabari": ["👨‍🏫 Личное сообщение учителя\n\n", "👨‍🏫 Teacher's personal message\n\n"],
        "👨‍🏫 O'qituvchining shaxsiy xabarinn": ["👨‍🏫 Личное сообщение учителяnn", "👨‍🏫 Teacher's personal messagenn"],
        "💡 Endi \"Webhook o'rnatish\" tugmasini bosing!": ["\n\n��� Теперь нажмите кнопку «Установить Webhook»!", "\n\n��� Now press the \"Set Webhook\" button!"],
        "📚 Guruh: {}n": ["📚 Группа: {}n", "📚 Group: {}n"],
        "📞 Raqamga qo'ng'iroq qilmoqchimisiz?": ["\n\n📞 Хотите позвонить по номеру?", "\n\n📞 Do you want to call the number?"],
        "📢 Kanal xabari o'chirildi": ["📢 Сообщение канала удалено", "📢 Channel message deleted"],
        "📢 Kanal: {}n": ["📢 Канал: {}n", "📢 Channel: {}n"],
        "📢 {} xabari o'chirildi": ["📢 Удалено сообщение: {}", "📢 {} message deleted"],
        "📬 Qabul qiluvchi: {}": ["📬 Получатель: {}", "📬 Recipient: {}"],
        "🤖 Bot: @{}n": ["🤖 Бот: @{}n", "🤖 Bot: @{}n"],
        "CRM bo'yicha savol bering yoki buyruq yozing — Luna reja tuzib, qadam-baqadam bajaradi va har bir qadamni ko'rsatib turadi.": ["Задайте вопрос о CRM или напишите команду — Luna составит план, выполнит его шаг за шагом и покажет каждый шаг.", "Ask a question about the CRM or write a command — Luna will make a plan, execute it step by step and show each step."],
        "Bu fayl turi qo'llanmaydi (rasm, PDF, TXT, CSV, DOC, XLS)": ["Этот тип файла не поддерживается (изображение, PDF, TXT, CSV, DOC, XLS)", "This file type is not supported (image, PDF, TXT, CSV, DOC, XLS)"],
        "Parol qo'yilmasa bo'sh qoldiring": ["Оставьте пустым, если пароль не нужен", "Leave empty if no password is set"],
        "Statistikani ko'rish uchun iltimos,": ["Чтобы увидеть статистику, пожалуйста, перейдите в раздел", "To view statistics, please go to the"],
        "bo'limiga o'tib ma'lumot qo'shing.": ["и добавьте данные.", "section and add data."],
        "Guruh ID odatda": ["ID группы обычно начинается с", "Group ID usually starts with"],
        "bilan boshlanadi. Bot'ni guruhga qo'shib,": [". Добавьте бота в группу и сделайте его", ". Add the bot to the group and make it"],
        "bilan boshlanadi. Bot'ni kanalga": [". Сделайте бота в канале", ". Make the bot in the channel"],
        "Belgilangan vaqt (": ["Установленное время (", "Set time ("],
        ") yetib kelgan — saqlanganda darhol to'langan holatga o'tadi.": [") наступило — при сохранении сразу станет оплаченным.", ") has arrived — when saved it will immediately become paid."],
        "Jami to'lanishi kerak summa:": ["Общая сумма к оплате:", "Total amount to be paid:"],
        "⚠️ Xatolik:": ["⚠️ Ошибка:", "⚠️ Error:"],
        "✅ Muvaffaqiyat:": ["✅ Успешно:", "✅ Success:"],
        "❌ Saqlash xatosi:": ["❌ Ошибка сохранения:", "❌ Save error:"],
        "Bot:": ["Бот:", "Bot:"]
    };

    // ===== b82 final batch (audit 110 + screenshots) =====
    Object.assign(EXTRA, {
        "To'liq ekran": ["Во весь экран", "Fullscreen"],
        "Ulangan {}": ["Подключено {}", "Connected {}"],
        "Kanal (Channel)": ["Канал", "Channel"], "Guruh (Group)": ["Группа", "Group"],
        "Gruppa (Group)": ["Группа", "Group"], "Kanal": ["Канал", "Channel"],
        "Oraliq": ["Период", "Range"], "Dan": ["С", "From"], "Gacha": ["До", "To"],
        "Qolgan": ["Осталось", "Remaining"], "QOLGAN": ["ОСТАЛОСЬ", "REMAINING"],
        "Qoldi": ["Осталось", "Remaining"],
        "Guruh / Fan Bo'yicha Daromad": ["Доход по группам / предметам", "Income by Group / Subject"],
        "Gruppa / Fan Bo'yicha Daromad": ["Доход по группам / предметам", "Income by Group / Subject"],
        "Guruh/Fan bo'yicha daromad": ["Доход по группам / предметам", "Income by Group / Subject"],
        "Qarzdorlar Ro'yxati ({} ta)": ["Список должников ({})", "Debtors List ({})"],
        "Qarzdorlar ro'yxati": ["Список должников", "Debtors list"],
        "Zarar maqsadi": ["Цель по убытку", "Loss goal"], "Foyda maqsadi": ["Цель по прибыли", "Profit goal"],
        "Maqsadga yetilgan": ["Цель достигнута", "Goal reached"],
        "Summa (masalan 10 000 000)": ["Сумма (например 10 000 000)", "Amount (e.g. 10 000 000)"],
        "Summani yozing, Foyda yoki Zarar tanlang — hozirgi sur'atda (oxirgi 30 kun) qancha vaqtda yig'ilishini hisoblab beraman.":
            ["Введите сумму, выберите «Прибыль» или «Убыток» — рассчитаю, за какое время соберётся при текущем темпе (последние 30 дней).",
             "Enter an amount and choose Profit or Loss — I will estimate how long it takes at the current rate (last 30 days)."],
        "Diqqat! Zarar maqsad summasiga yetdi!": ["Внимание! Убыток достиг целевой суммы!", "Attention! Loss has reached the goal amount!"],
        "Oxirgi chiqimlar ({}):": ["Последние расходы ({}):", "Recent expenses ({}):"],
        "Excel (CSV) fayl yuklandi": ["Файл Excel (CSV) загружен", "Excel (CSV) file downloaded"],
        "Masalan: Fizika": ["Например: Физика", "Example: Physics"],
        "Masalan": ["Например", "Example"],
        "Toshkent rasmini topib ber": ["Найди фото Ташкента", "Find a photo of Tashkent"],
        "Kompyuter": ["Компьютер", "Computer"], "Telefon": ["Телефон", "Phone"], "Planshet": ["Планшет", "Tablet"],
        "Chrome (Kompyuter)": ["Chrome (Компьютер)", "Chrome (Computer)"],
        "Obuna tugashiga oz qoldi!": ["Подписка скоро истекает!", "Subscription expiring soon!"],
        "⚠ Obuna tugashiga oz qoldi!": ["⚠ Подписка скоро истекает!", "⚠ Subscription expiring soon!"],
        "Obuna muddati tugagan!": ["Срок подписки истёк!", "Subscription expired!"],
        "⚠ Obuna muddati tugagan!": ["⚠ Срок подписки истёк!", "⚠ Subscription expired!"],
        "Obuna muddati tugagan. Uzaytirish uchun Sozlamalarga kiring yoki qo'llab-quvvatlash bilan bog'laning.":
            ["Срок подписки истёк. Для продления зайдите в Настройки или свяжитесь с поддержкой.",
             "Subscription expired. Go to Settings to renew or contact support."],
        "Yuborgan: {}": ["Отправил: {}", "Sent by: {}"], "Yuborgan": ["Отправил", "Sent by"],
        "Tasdiqlaysizmi? ({} ta amal)": ["Подтверждаете? ({} действия)", "Confirm? ({} actions)"],
        "tasdiqlandi": ["подтверждено", "confirmed"], "bekor qilindi": ["отменено", "cancelled"],
        "To'xtatildi — bajarilganlar saqlandi": ["Остановлено — выполненное сохранено", "Stopped — completed work saved"],
        "To'xtadi — bajarilganlar saqlandi": ["Остановилось — выполненное сохранено", "Stopped — completed work saved"],
        "Server xatosi ({})": ["Ошибка сервера ({})", "Server error ({})"],
        "Model almashdi: {}": ["Модель сменилась: {}", "Model switched: {}"],
        "Chiziqli grafik": ["Линейный график", "Line chart"], "Ustunli grafik": ["Столбчатый график", "Bar chart"],
        "Doiraviy grafik": ["Круговой график", "Pie chart"], "Halqa grafik": ["Кольцевой график", "Donut chart"],
        "jami": ["всего", "total"], "Jami": ["Всего", "Total"],
        "Ro'yxat kalitingiz bilan provayderdan olindi ({} ta model).":
            ["Список получен от провайдера по вашему ключу ({} моделей).", "List fetched from the provider with your key ({} models)."],
        "Qo'yilgan kod · {} qator": ["Вставленный код · {} строк", "Pasted code · {} lines"],
        "{} qator · {} KB · qisqartirilgan": ["{} строк · {} KB · сокращено", "{} lines · {} KB · truncated"],
        "{} qator · {} KB": ["{} строк · {} KB", "{} lines · {} KB"],
        "Kod · {} qator": ["Код · {} строк", "Code · {} lines"],
        "{} qator": ["{} строк", "{} lines"],
        "Manba {}": ["Источник {}", "Source {}"], "Qator {}": ["Ряд {}", "Series {}"], "Nusxalash": ["Копировать", "Copy"], "Kod": ["Код", "Code"], "Manba": ["Источник", "Source"],
        "Barchasini ko'rsatish": ["Показать всё", "Show all"],
        "Yig'ish": ["Свернуть", "Collapse"],
        "Sabab yozilishi shart!": ["Причина обязательна!", "Reason is required!"],
        "{}: Sabab yozilishi shart!": ["{}: Причина обязательна!", "{}: Reason is required!"],
        "Saqlanmadi: {}": ["Не сохранено: {}", "Not saved: {}"],
        "O'quvchilar: {} yuborildi": ["Ученики: отправлено {}", "Students: {} sent"],
        "{} xato": ["{} ошибок", "{} failed"],
        "{} o'tkazildi (botga ulanmagan)": ["{} пропущено (не подключены к боту)", "{} skipped (not connected to bot)"],
        "{} o'tkazildi": ["{} пропущено", "{} skipped"],
        "O'qituvchi: {}": ["Учитель: {}", "Teacher: {}"],
        "Davomat muzlatildi.": ["Посещаемость заморожена.", "Attendance frozen."],
        "Keyingi darsgacha tahrirlash mumkin.": ["Редактировать можно до следующего урока.", "Editable until the next lesson."],
        "Yuborilgan va muzlatilgan · {}": ["Отправлено и заморожено · {}", "Sent and frozen · {}"],
        "To'liq muzlagan (keyingi dars vaqti o'tgan)": ["Полностью заморожено (время следующего урока прошло)", "Fully frozen (next lesson time has passed)"],
        "{} ulandi!": ["{} подключён!", "{} connected!"],
        "Masalan: Matematika, Mental arifmetika...": ["Например: Математика, Ментальная арифметика...", "Example: Mathematics, Mental arithmetic..."],
        "Guruh ID odatda": ["ID группы обычно начинается с", "Group ID usually starts with"],
        "Kanal ID": ["ID канала", "Channel ID"],
        "bilan boshlanadi. Bot'ni kanalga": ["Сделайте бота в канале", "Make the bot in the channel"],
        "O'quvchilarga shaxsiy xabar yuboriladi": ["Ученикам будет отправлено личное сообщение", "Students will receive a personal message"],
        "O'qituvchiga shaxsiy xabar yuboriladi": ["Учителю будет отправлено личное сообщение", "The teacher will receive a personal message"],
        "Yuborilgach davomat muzlaydi. Tahrirlash faqat keyingi darsgacha mumkin, keyin to'liq muzlaydi.":
            ["После отправки посещаемость заморозится. Редактировать можно только до следующего урока, затем заморозка полная.",
             "After sending, attendance freezes. Editing is possible only until the next lesson, then it fully freezes."],
        "{} xabari": ["Сообщение {}", "{} message"],
        "O'quvchilarning shaxsiy xabarlari": ["Личные сообщения учеников", "Students' personal messages"],
        "Qolgan vaqt: {}.": ["Осталось времени: {}.", "Time left: {}."],
        "{} xabari o'chirildi": ["Сообщение {} удалено", "{} message deleted"],
        "Tekshirildi! Bot: @{}": ["Проверено! Бот: @{}", "Verified! Bot: @{}"],
        "Chat: {} (bot admin)": ["Чат: {} (бот — администратор)", "Chat: {} (bot is admin)"],
        "Guruhni saqlasangiz bot avtomatik ulanadi.": ["При сохранении группы бот подключится автоматически.", "When you save the group, the bot connects automatically."],
        "Muvaffaqiyatli ulandi!": ["Успешно подключено!", "Connected successfully!"],
        "Webhook o'rnatildi!": ["Вебхук установлен!", "Webhook set!"],
        "Telegram sozlamalari saqlandi!": ["Настройки Telegram сохранены!", "Telegram settings saved!"],
        "Guruh saqlandi, lekin bot ulanmadi: {}": ["Группа сохранена, но бот не подключился: {}", "Group saved, but the bot did not connect: {}"],
        "({} ta fan)": ["({} предметов)", "({} subjects)"],
        "Jami qarzdorlik: {}. Sahifa pastidagi \"Qarzlar\" bo'limidan to'lashingiz mumkin.":
            ["Общая задолженность: {}. Оплатить можно в разделе «Долги» внизу страницы.",
             "Total debt: {}. You can pay in the \"Debts\" section at the bottom of the page."],
        "Jami to'lanishi kerak: {}. Pastdagi \"Qarzlar\" bo'limidan to'lashingiz mumkin.":
            ["Всего к оплате: {}. Оплатить можно в разделе «Долги» ниже.",
             "Total to pay: {}. You can pay in the \"Debts\" section below."],
        "Kunlik: boshlanish vaqtidan 24 soat o'tgach 1-qarz yoziladi, keyin har 24 soatda":
            ["Ежедневно: через 24 часа после начала записывается 1-й долг, затем каждые 24 часа",
             "Daily: the 1st debt is recorded 24 hours after the start, then every 24 hours"],
        "Oylik (oldindan): boshlanish vaqti kelishi bilan darhol 1-qarz yoziladi, keyin har oy o'sha kun va soatda":
            ["Ежемесячно (заранее): как только наступает время начала, сразу записывается 1-й долг, затем каждый месяц в тот же день и час",
             "Monthly (in advance): as soon as the start time arrives, the 1st debt is recorded immediately, then every month on the same day and time"],
        "Oylik (oy oxirida): boshlanish vaqtidan 1 oy o'tgach 1-qarz yoziladi, keyin har oy o'sha kun va soatda":
            ["Ежемесячно (в конце месяца): через 1 месяц после начала записывается 1-й долг, затем каждый месяц в тот же день и час",
             "Monthly (at month end): the 1st debt is recorded 1 month after the start, then every month on the same day and time"],
        "Davr:": ["Период:", "Period:"], "Davr": ["Период", "Period"],
        "{} kam": ["на {} меньше", "{} less"], "{} ko'p": ["на {} больше", "{} more"],
        "Qarzlarni to'lash ({})": ["Оплатить долги ({})", "Pay debts ({})"],
        "To'liq summa!": ["Полная сумма!", "Full amount!"],
        "Qoldiqni qo'yish ({})": ["Внести остаток ({})", "Apply remaining ({})"],
        "To'liq summa qo'yildi: {}": ["Внесена полная сумма: {}", "Full amount applied: {}"],
        "Xush kelibsiz, {}!": ["Добро пожаловать, {}!", "Welcome, {}!"],
        "Fayl juda katta (maks 8 MB)": ["Файл слишком большой (макс. 8 MB)", "File too large (max 8 MB)"],
        "Bu fayl turi qo'llanmaydi (rasm, PDF, TXT, CSV, DOC, XLS)":
            ["Этот тип файла не поддерживается (изображение, PDF, TXT, CSV, DOC, XLS)",
             "This file type is not supported (image, PDF, TXT, CSV, DOC, XLS)"],
        "Bu chat o'chirilsinmi?": ["Удалить этот чат?", "Delete this chat?"],
        "Chat nomi:": ["Название чата:", "Chat name:"],
        "Sababni yozing:": ["Напишите причину:", "Write the reason:"],
        "O'quvchi ID topilmadi!": ["ID ученика не найден!", "Student ID not found!"],
        "O'quvchi topilmadi!": ["Ученик не найден!", "Student not found!"],
        "Joylashuvingizni xodim manzili sifatida belgilaysizmi?":
            ["Установить ваше местоположение как адрес сотрудника?", "Set your location as the staff address?"],
        "Joylashuvingizni o'quvchi manzili sifatida belgilashni xohlaysizmi?":
            ["Хотите установить ваше местоположение как адрес ученика?", "Do you want to set your location as the student address?"],
        "Joylashuvingizni o'qituvchi manzili sifatida belgilashni xohlaysizmi?":
            ["Хотите установить ваше местоположение как адрес учителя?", "Do you want to set your location as the teacher address?"],
        "Raqamga qo'ng'iroq qilmoqchimisiz? {}": ["Позвонить на номер? {}", "Call this number? {}"],
        "Sozlamalar saqlandi, lekin:": ["Настройки сохранены, но:", "Settings saved, but:"],
        "Faol o'quvchilarning oylik to'lovlari yig'indisi ({} ta o'quvchi); yig'ilgan — joriy oyda to'langan o'quvchi to'lovlari (Boshqa daromad kirmaydi).":
            ["Сумма ежемесячных платежей активных учеников ({} учеников); собрано — платежи учеников за текущий месяц (прочий доход не входит).",
             "Sum of active students' monthly payments ({} students); collected — student payments paid this month (other income excluded)."],
        "Faol o'quvchi bor ({} ta), lekin oylik to'lov summasi belgilanmagan — o'quvchi profilida summani kiriting, shunda kutilayotgan tushum hisoblanadi.":
            ["Есть активные ученики ({}), но сумма ежемесячного платежа не указана — введите сумму в профиле ученика, тогда ожидаемый доход будет рассчитан.",
             "There are active students ({}), but the monthly payment amount is not set — enter it in the student profile so expected income can be calculated."],
        "Faol o'quvchi yo'q yoki oylik to'lov belgilanmagan — o'quvchi qo'shib, oylik to'lov summasini kiriting, shunda kutilayotgan tushum hisoblanadi.":
            ["Нет активных учеников или не указан ежемесячный платёж — добавьте ученика и введите сумму ежемесячного платежа, тогда ожидаемый доход будет рассчитан.",
             "No active students or monthly payment not set — add a student and enter the monthly payment amount so expected income can be calculated."],
        "(Bugun)": ["(Сегодня)", "(Today)"], "(Hafta)": ["(Неделя)", "(Week)"],
        "(Oy)": ["(Месяц)", "(Month)"], "(Barchasi)": ["(Все)", "(All)"], "(Oraliq)": ["(Период)", "(Range)"],
        "Daromad Dinamikasi": ["Динамика дохода", "Income Dynamics"],
        "Guruhlar To'lishi": ["Заполненность групп", "Group Fill"],
        "To'lov Usullari Kesimi": ["Разбивка по способам оплаты", "Payment Methods Breakdown"],
        "Kutilayotgan tushum": ["Ожидаемый доход", "Expected income"],
        "Kutilayotgan": ["Ожидается", "Expected"], "Yig'ilgan": ["Собрано", "Collected"],
        "oldingi davrga nisbatan: —": ["по сравнению с предыдущим периодом: —", "vs previous period: —"],
        "barcha davr uchun": ["за весь период", "for all time"],
        "joriy holat": ["текущее состояние", "current state"], "joriy oy": ["текущий месяц", "current month"],
        "Hozirgi sur'atda yig'ilmaydi": ["При текущем темпе не соберётся", "Will not collect at the current rate"],
        "Taxminan": ["Примерно", "Approximately"],
        "ichida yig'iladi —": ["соберётся за —", "will collect within —"],
        "gacha.": ["до.", "by."],
        "Oxirgi 30 kunda:": ["За последние 30 дней:", "Last 30 days:"],
        "Kunlik o'rtacha:": ["Среднее за день:", "Daily average:"],
        "Maqsad": ["Цель", "Goal"], "Maqsad summasi": ["Сумма цели", "Goal amount"], "Maqsad turi": ["Тип цели", "Goal type"],
        "Sana filtri": ["Фильтр по дате", "Date filter"],
        "Sana filtri pul kartalari, grafik va kesimlarga ta'sir qiladi. Faol o'quvchilar, davomat va qarzdorlik — joriy holat.":
            ["Фильтр по дате влияет на денежные карточки, график и срезы. Активные ученики, посещаемость и задолженность — текущее состояние.",
             "The date filter affects money cards, the chart and breakdowns. Active students, attendance and debt are current state."],
        "Bu davrda daromad yo'q": ["В этом периоде нет дохода", "No income in this period"],
        "Noma'lum": ["Неизвестно", "Unknown"],
        "IP manzilni nusxalash": ["Скопировать IP-адрес", "Copy IP address"],
        "Mahalliy tarmoq": ["Локальная сеть", "Local network"],
        "City of London, United Kingdom": ["Лондон, Великобритания", "London, United Kingdom"],
        "United Kingdom": ["Великобритания", "United Kingdom"],
        "O'zbekiston": ["Узбекистан", "Uzbekistan"],
        "Tashkent": ["Ташкент", "Tashkent"], "Toshkent": ["Ташкент", "Tashkent"],
        "-kun": ["-й день", ""], "hisobot": ["отчёт", "report"], "xodimlar": ["сотрудники", "staff"],
        "{} (Kompyuter)": ["{} (Компьютер)", "{} (Computer)"], "{} (Telefon)": ["{} (Телефон)", "{} (Phone)"], "{} (Planshet)": ["{} (Планшет)", "{} (Tablet)"],
        "F.I.SH": ["Ф.И.О.", "Full name"], "Lavozimi": ["Должность", "Position"], "Telefon": ["Телефон", "Phone"],
        "Summa (so'm)": ["Сумма (сум)", "Amount (UZS)"], "To'lov turi": ["Тип оплаты", "Payment type"],
        "To'lanmagan qarzlar soni": ["Количество неоплаченных долгов", "Unpaid debts count"],
        "Qarz summasi (so'm)": ["Сумма долга (сум)", "Debt amount (UZS)"], "Qo'shilgan sana": ["Дата добавления", "Date added"],
        "Maosh": ["Зарплата", "Salary"], "Qarzlar soni": ["Количество долгов", "Debts count"], "Qarz summasi": ["Сумма долга", "Debt amount"],
        "Ko'rsatkich": ["Показатель", "Metric"], "Summa": ["Сумма", "Amount"], "Umumiy daromad": ["Общий доход", "Total income"],
        "Zarar (maoshlar)": ["Убыток (зарплаты)", "Loss (salaries)"], "Kutilayotgan tushum (joriy oy)": ["Ожидаемый доход (текущий месяц)", "Expected income (current month)"],
        "Yig'ilgan (joriy oy)": ["Собрано (текущий месяц)", "Collected (current month)"], "Tranzaksiyalar": ["Транзакции", "Transactions"],
        "Kim / izoh": ["Кто / комментарий", "Who / note"], "To'lov usuli": ["Способ оплаты", "Payment method"],
        "Kechikkan kun": ["Дней просрочки", "Days overdue"], "Qarz (so'm)": ["Долг (сум)", "Debt (UZS)"],
        "O'quvchi to'lovi": ["Платёж ученика", "Student payment"], "O'qituvchi maoshi": ["Зарплата учителя", "Teacher salary"], "Xodim maoshi": ["Зарплата сотрудника", "Staff salary"],
        "Xarita": ["Карта", "Map"], "CludeCRM - Xarita": ["CludeCRM - Карта", "CludeCRM - Map"],
        "O'quv markaz va o'qituvchilar uyi yo'llari": ["Учебный центр и маршруты от домов учителей", "Education center and routes from teachers' homes"],
        "Joylashuv": ["Местоположение", "Location"],
        "Barchasini ko'rsatish": ["Показать все", "Show all"],
        "GPS orqali joylashuvni aniqlash": ["Определить местоположение по GPS", "Detect location via GPS"],
        "Joylashuv aniqlanmoqda...": ["Определение местоположения...", "Detecting location..."],
        "Joylashuv aniqlandi — markaz belgilandi": ["Местоположение определено — центр отмечен", "Location detected — center marked"],
        "Joylashuvga ruxsat berilmadi": ["Доступ к местоположению запрещён", "Location permission denied"],
        "Joylashuvni aniqlab bo'lmadi": ["Не удалось определить местоположение", "Could not detect location"],
        "GPS yoqildi — harakat real vaqtda ko'rinadi": ["GPS включён — движение видно в реальном времени", "GPS on — your movement is shown live"],
        "GPS kuzatuv to'xtatildi": ["Отслеживание GPS остановлено", "GPS tracking stopped"],
        "GPS kuzatuvni to'xtatish": ["Остановить отслеживание GPS", "Stop GPS tracking"],
        "Joylashuvimga qaytish": ["Вернуться к моему местоположению", "Back to my location"],
        "Markaz ko'chirildi": ["Центр перемещён", "Center moved"],
        "Markazni ko'chirish uchun yana {} marta bosing": ["Нажмите ещё {} раз(а), чтобы переместить центр", "Tap {} more time(s) to move the center"],
        "Markazni belgilash uchun xaritani 3 marta ketma-ket bosing": ["Нажмите на карту 3 раза подряд, чтобы отметить центр", "Tap the map 3 times in a row to set the center"],
        "Markazni ko'chirish uchun xaritani 3 marta ketma-ket bosing yoki belgini suring.": ["Чтобы переместить центр, нажмите на карту 3 раза подряд или перетащите метку.", "To move the center, tap the map 3 times in a row or drag the marker."],
        "O'quv markaz joylashuvi": ["Расположение учебного центра", "Education center location"],
        "Manzil qidirish": ["Поиск адреса", "Search address"],
        "Masalan: Andijon, Bobur bog'i": ["Например: Андижан, парк Бабура", "Example: Andijan, Babur park"],
        "Xaritani bosing yoki belgini suring — markaz joyi belgilanadi.": ["Нажмите на карту или перетащите метку — место центра будет отмечено.", "Click the map or drag the marker to set the center location."],
        "Radius (metr)": ["Радиус (метры)", "Radius (meters)"],
        "Uy joyi belgilanmagan o'qituvchida \"Belgilash\"ni bosib, xaritada uyini bosing.": ["У учителя без дома нажмите «Отметить» и укажите его дом на карте.", "For a teacher without a home location, press \"Mark\" and click their home on the map."],
        "O'quv markaz": ["Учебный центр", "Education center"],
        "Markaz belgilandi — saqlashni bosing": ["Центр отмечен — нажмите «Сохранить»", "Center marked — press Save"],
        "Yo'l topilmadi — to'g'ri chiziq": ["Маршрут не найден — прямая линия", "No route found — straight line"],
        "Joyi belgilangan": ["Место отмечено", "Location set"],
        "Uy joyi belgilanmagan": ["Дом не отмечен", "Home not set"],
        "Belgilash": ["Отметить", "Mark"],
        "Xaritada o'qituvchi uyini bosing": ["Укажите дом учителя на карте", "Click the teacher's home on the map"],
        "O'qituvchi uyi saqlandi — markazni saqlashni unutmang": ["Дом учителя сохранён — не забудьте сохранить центр", "Teacher's home saved — don't forget to save the center"],
        "Avval xaritada markaz joyini belgilang": ["Сначала отметьте место центра на карте", "First mark the center location on the map"],
        "Yo'llar chizilyapti...": ["Маршруты строятся...", "Drawing routes..."],
        "Manzil topilmadi": ["Адрес не найден", "Address not found"],
        "Qidiruv xatosi": ["Ошибка поиска", "Search error"],
        "Xaritani bosib o'quv markaz joyini belgilang": ["Нажмите на карту и отметьте место учебного центра", "Click the map to mark the education center location"],
        "{} soat {} daqiqa": ["{} ч {} мин", "{} h {} min"], "{} daqiqa": ["{} мин", "{} min"],
        "Saqlanyapti...": ["Сохраняется...", "Saving..."], "Qidirilyapti...": ["Идёт поиск...", "Searching..."],
        "O'zgartirish": ["Изменить", "Change"], "Xato: {}": ["Ошибка: {}", "Error: {}"],
        "Yuklash xatosi: {}": ["Ошибка загрузки: {}", "Loading error: {}"]
    });
    Object.keys(EXTRA).forEach(k => { byNorm.set(norm(k), { ru: EXTRA[k][0], en: EXTRA[k][1] }); });

    // Template phrases containing {} -> regex
    const templates = [];
    byNorm.forEach((v, k) => {
        if (k.includes('{}')) {
            const rx = new RegExp('^' + k.split('{}').map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$');
            templates.push({ rx, v });
        }
    });

    templates.sort((a, b) => b.rx.source.length - a.rx.source.length);
    function trExact(s, lang) {
        const hit = byNorm.get(norm(s));
        return hit ? (hit[lang] || s) : null;
    }

    function translate(raw, lang) {
        if (!raw || lang === 'uz') return raw;
        const lead = (raw.match(/^\s*/) || [''])[0];
        const trail = (raw.match(/\s*$/) || [''])[0];
        const s = norm(raw);
        if (!s || !/[A-Za-z']/.test(s)) return raw;
        let hit = trExact(s, lang);
        if (hit !== null) return lead + hit + trail;

        // Countdown: "30 kun 20 soat 07 daqiqa 45 soniya" (+ optional "(Vaqti keldi)")
        if (/^(?:\d+\s+(?:kun|soat|daqiqa|soniya|hafta|oy|yil)\s*)+(\(Vaqti keldi\))?$/.test(s)) {
            const units = { kun: ['дней', 'days'], soat: ['часов', 'hours'], daqiqa: ['минут', 'minutes'], soniya: ['секунд', 'seconds'], hafta: ['недель', 'weeks'], oy: ['мес.', 'mo.'], yil: ['лет', 'years'] };
            let out = s.replace(/\b(kun|soat|daqiqa|soniya|hafta|oy|yil)\b/g, u => units[u][lang === 'ru' ? 0 : 1]);
            out = out.replace('(Vaqti keldi)', lang === 'ru' ? '(Время пришло)' : '(Due now)');
            return lead + out + trail;
        }
        // "(0 ta to'lanmagan)" / "3 ta to'lanmagan qarz mavjud" / "Diqqat! Xodimda 2 ta to'lanmagan to'lov (qarz) mavjud"
        let dm = s.match(/^\(?(\d+)\s+ta\s+to'lanmagan\)?$/);
        if (dm) return lead + (s.startsWith('(') ? '(' : '') + dm[1] + (lang === 'ru' ? ' неоплачено' : ' unpaid') + (s.endsWith(')') ? ')' : '') + trail;
        dm = s.match(/^(Diqqat!\s+)?(?:(Xodimda|O'qituvchida|O'quvchida)\s+)?(\d+)\s+ta\s+to'lanmagan\s+(qarz|to'lov \(qarz\)|maosh qarzi)\s+mavjud!?$/);
        if (dm) {
            const who = { Xodimda: ['У сотрудника', 'The staff member has'], "O'qituvchida": ['У учителя', 'The teacher has'], "O'quvchida": ['У ученика', 'The student has'] }[dm[2]];
            const what = lang === 'ru' ? 'неоплаченных долгов' : 'unpaid debts';
            const att = dm[1] ? (lang === 'ru' ? 'Внимание! ' : 'Attention! ') : '';
            return lead + att + (who ? who[lang === 'ru' ? 0 : 1] + ' ' : '') + dm[3] + ' ' + what + trail;
        }

        // b79: "(0 ta dars, 0:00 soat)" / "(2 ta)" / "2026-12 to'lovi"
        let pm = s.match(/^\(?(\d+)\s+ta\s+dars,\s*(\d+):(\d{2})\s+soat\)?$/);
        if (pm) {
            const n = parseInt(pm[1], 10);
            const open = s.startsWith('(') ? '(' : '', close = s.endsWith(')') ? ')' : '';
            if (lang === 'ru') {
                const w = (n % 10 === 1 && n % 100 !== 11) ? 'урок' : ((n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'урока' : 'уроков');
                return lead + open + n + ' ' + w + ', ' + pm[2] + ':' + pm[3] + ' часов' + close + trail;
            }
            return lead + open + n + (n === 1 ? ' lesson, ' : ' lessons, ') + pm[2] + ':' + pm[3] + ' hours' + close + trail;
        }
        pm = s.match(/^\(?(\d+)\s+ta\)?$/);
        if (pm) {
            const open = s.startsWith('(') ? '(' : '', close = s.endsWith(')') ? ')' : '';
            return lead + open + pm[1] + (lang === 'ru' ? ' шт.' : '') + close + trail;
        }
        pm = s.match(/^(\d{4}-\d{2})\s+to'lovi$/);
        if (pm) return lead + (lang === 'ru' ? 'Платёж за ' + pm[1] : 'Payment for ' + pm[1]) + trail;

        // Weekday sequence in one node: "DUSH SESH CHOR ..." / full names
        if (/^(DUSH|SESH|CHOR|PAY|JUMA|SHAN|YAK|Dushanba|Seshanba|Chorshanba|Payshanba|Juma|Shanba|Yakshanba)(\s+(DUSH|SESH|CHOR|PAY|JUMA|SHAN|YAK|Dushanba|Seshanba|Chorshanba|Payshanba|Juma|Shanba|Yakshanba))+$/.test(s)) {
            return lead + s.split(/\s+/).map(w => trExact(w, lang) || w).join(' ') + trail;
        }

        // Weekday lock sentences: "16 dekabr, 2026 kuni dars yo'q (Chorshanba)."
        let wm = s.match(/^(.+?)\s+kuni\s+(dars|ish)\s+yo'q\s*\(([^)]+)\)\.?$/);
        if (wm) {
            const wd = translate(wm[3], lang).trim();
            const datePart = translate(wm[1], lang).trim();
            if (lang === 'ru') return lead + datePart + (wm[2] === 'dars' ? ' нет урока (' : ' нет работы (') + wd + ').' + trail;
            return lead + 'No ' + (wm[2] === 'dars' ? 'lesson' : 'work') + ' on ' + datePart + ' (' + wd + ').' + trail;
        }
        wm = s.match(/^(.+?)\s+kuni\s+(dars|ish)\s+yo'q\.?$/);
        if (wm) {
            const datePart = translate(wm[1], lang).trim();
            if (lang === 'ru') return lead + datePart + (wm[2] === 'dars' ? ' нет урока.' : ' нет работы.') + trail;
            return lead + 'No ' + (wm[2] === 'dars' ? 'lesson' : 'work') + ' on ' + datePart + '.' + trail;
        }
        wm = s.match(/^(.+?)\s+kuni\s+davomat\s+mavjud\s+emas\.?$/);
        if (wm) {
            const datePart = translate(wm[1], lang).trim();
            return lead + (lang === 'ru' ? 'Нет посещаемости за ' + datePart + '.' : 'No attendance for ' + datePart + '.') + trail;
        }
        wm = s.match(/^(Bugun|.+?)\s+(dars|ish)\s+kuni\s+emas\.?$/);
        if (wm) {
            const when = translate(wm[1], lang).trim();
            if (lang === 'ru') return lead + when + (wm[2] === 'dars' ? ' — не учебный день.' : ' — не рабочий день.') + trail;
            return lead + when + (wm[2] === 'dars' ? ' is not a class day.' : ' is not a work day.') + trail;
        }


        // b100: toast prefixes / loaded messages
        let tm = s.match(/^(❌\s*)?(Xatolik yuz berdi|Saqlanmadi|Tarmoq xatosi|Guruh saqlandi, lekin bot ulanmadi):\s*(.+)$/);
        if (tm) {
            const lbl = {
                'Xatolik yuz berdi': ['Произошла ошибка', 'An error occurred'],
                'Saqlanmadi': ['Не сохранено', 'Not saved'],
                'Tarmoq xatosi': ['Ошибка сети', 'Network error'],
                'Guruh saqlandi, lekin bot ulanmadi': ['Группа сохранена, но бот не подключён', 'Group saved, but the bot was not connected']
            }[tm[2]];
            return lead + (tm[1] || '') + lbl[lang === 'ru' ? 0 : 1] + ': ' + translate(tm[3], lang).trim() + trail;
        }
        tm = s.match(/^(.+?)\s+yuklandi!?$/);
        if (tm) {
            const subj = trExact(tm[1], lang);
            if (subj !== null) return lead + subj + (lang === 'ru' ? ' загружено' : ' loaded') + trail;
        }

        // b83: "Ulangan qurilmalar: 1 ta"
        let um = s.match(/^Ulangan qurilmalar:\s*(\d+)\s*ta$/);
        if (um) return lead + (lang === 'ru' ? 'Подключённые устройства: ' + um[1] + ' шт.' : 'Connected devices: ' + um[1]) + trail;

        // b82 patterns
        let bm = s.match(/^Yuklanmoqda\.\.\.\s*(\d+)%$/);
        if (bm) return lead + (lang === 'ru' ? 'Загрузка... ' : 'Uploading... ') + bm[1] + '%' + trail;
        bm = s.match(/^Ishlayapman\.\.\.\s*(\d+)s$/);
        if (bm) return lead + (lang === 'ru' ? 'Работаю... ' : 'Working... ') + bm[1] + (lang === 'ru' ? 'с' : 's') + trail;
        bm = s.match(/^Obuna tugashiga\s+(.+?)\s+qoldi\.\s+Uzaytirish uchun Sozlamalarga kiring\.$/);
        if (bm) {
            const left = translate(bm[1], lang).trim();
            return lead + (lang === 'ru'
                ? 'До истечения подписки осталось ' + left + '. Для продления зайдите в Настройки.'
                : left + ' left until the subscription expires. Go to Settings to renew.') + trail;
        }
        bm = s.match(/^Obuna tugashiga\s+(.+?)\s+qoldi!.*Uzaytirish.*$/);
        if (bm) {
            const left = translate(bm[1], lang).trim();
            return lead + (lang === 'ru'
                ? 'До истечения подписки осталось ' + left + '! Продлите заранее, чтобы не было перерыва.'
                : left + ' left until the subscription expires! Renew in advance to avoid interruption.') + trail;
        }
        bm = s.match(/^kunlik o'rtacha\s+(zarar|foyda)\s+(.+?)\/kun\.$/i);
        if (bm) {
            const amt = translate(bm[2], lang).trim();
            return lead + (lang === 'ru'
                ? 'средний ' + (bm[1].toLowerCase() === 'zarar' ? 'убыток' : 'прибыль') + ' за день ' + amt + '/день.'
                : 'average daily ' + (bm[1].toLowerCase() === 'zarar' ? 'loss' : 'profit') + ' ' + amt + '/day.') + trail;
        }
        bm = s.match(/^([\d][\d\s.,]*)\s+so'm\/kun$/);
        if (bm) return lead + bm[1].trim() + (lang === 'ru' ? ' сум/день' : ' UZS/day') + trail;
        bm = s.match(/^([\d][\d.,]*)\s+(ming|mln|mlrd)$/);
        if (bm) {
            const u = { ming: ['тыс.', 'K'], mln: ['млн', 'M'], mlrd: ['млрд', 'B'] }[bm[2]];
            return lead + bm[1] + ' ' + u[lang === 'ru' ? 0 : 1] + trail;
        }
        bm = s.match(/^Bugun\s+(dars|ish)\s+kuni emas\.\s+Avval qulfni oching\.$/);
        if (bm) return lead + (lang === 'ru'
            ? 'Сегодня не ' + (bm[1] === 'dars' ? 'учебный' : 'рабочий') + ' день. Сначала разблокируйте.'
            : 'Today is not a ' + (bm[1] === 'dars' ? 'class' : 'work') + ' day. Unlock first.') + trail;
        bm = s.match(/^Davomatni tahrirlab qayta yuborish faqat keyingi darsgacha(.*) mumkin\.\s+Keyingi dars boshlangach davomat to'liq muzlaydi va Tahrirlash tugmasi yo'qoladi\.(.*)$/);
        if (bm) return lead + (lang === 'ru'
            ? 'Редактировать и повторно отправить посещаемость можно только до следующего урока' + translate(bm[1], lang).trim() + '. Когда начнётся следующий урок, посещаемость полностью заморозится и кнопка «Редактировать» исчезнет.' + translate(bm[2], lang).trim()
            : 'Attendance can be edited and resent only until the next lesson' + translate(bm[1], lang).trim() + '. Once the next lesson starts, attendance fully freezes and the Edit button disappears.' + translate(bm[2], lang).trim()) + trail;
        bm = s.match(/^(.+?)\s+(kam|ko'p)$/);
        if (bm) { const amt = translate(bm[1], lang).trim(); return lead + (lang === 'ru' ? 'на ' + amt + (bm[2] === 'kam' ? ' меньше' : ' больше') : amt + (bm[2] === 'kam' ? ' less' : ' more')) + trail; }
        if (s === 'Davom etasizmi?') return lead + (lang === 'ru' ? 'Продолжить?' : 'Continue?') + trail;

        for (const t of templates) {
            const m = s.match(t.rx);
            if (m) {
                let out = t.v[lang] || s, i = 1;
                out = out.replace(/\{\}/g, () => translate(m[i++] || '', lang).trim());
                return lead + out + trail;
            }
        }
        let cm = s.match(/^(.{2,60}):$/);
        if (cm) { const l = trExact(cm[1], lang); if (l !== null) return lead + l + ':' + trail; }
        // "Label: value" / "Label — value": translate known label, keep value (names/data)
        let m = s.match(/^([^:—–-]{2,60})([:—–-])\s+(.+)$/);
        if (m) {
            const label = trExact(m[1], lang);
            if (label !== null) return lead + label + m[2] + ' ' + translate(m[3], lang).trim() + trail;
        }
        // Parenthesised suffix/prefix
        m = s.match(/^(.+?)\s*\((.+)\)$/);
        if (m) {
            const a = trExact(m[1], lang), b = translate(m[2], lang).trim();
            if (a !== null) return lead + a + ' (' + b + ')' + trail;
        }
        // Number + known phrase, e.g. "12 ta", "5 daqiqa oldin", "3 kun qoldi"
        m = s.match(/^([\d][\d\s.,%]*)\s+(.+)$/);
        if (m) {
            const rest = translate(m[2], lang).trim();
            if (rest !== m[2]) return lead + m[1].trim() + ' ' + rest + trail;
        }
        // Known phrase + number / amount
        m = s.match(/^(.+?)\s+([\d][\d\s.,%]*\s*(?:so'm|ta|kun|oy|yil|%)?)$/i);
        if (m) {
            const head = trExact(m[1], lang);
            if (head !== null) return lead + head + ' ' + translate(m[2], lang).trim() + trail;
        }
        // Date with Uzbek month: "16 dekabr 2026" / "16-dekabr"
        m = s.match(/^(\d{1,2})[-\s]+([A-Za-z']+)(?:,?\s+(\d{4}))?(.*)$/);
        if (m) {
            const mon = trExact(m[2], lang);
            if (mon !== null && /^(yanvar|fevral|mart|aprel|may|iyun|iyul|avgust|sentabr|oktabr|noyabr|dekabr)$/i.test(m[2])) {
                const rest = m[4] ? translate(m[4].trim(), lang).trim() : '';
                return lead + m[1] + ' ' + mon + (m[3] ? ', ' + m[3] : '') + (rest ? ' ' + rest : '') + trail;
            }
        }
        // Slash / bullet separated UI fragments, each exact
        if (/[•·|/]/.test(s) && s.length < 160) {
            const parts = s.split(/\s*([•·|/])\s*/);
            let changed = false;
            const out = parts.map(p => {
                if (/^[•·|/]$/.test(p)) return ' ' + p + ' ';
                const h = trExact(p, lang) || translate(p, lang).trim();
                if (h !== p) changed = true;
                return h;
            }).join('').replace(/\s+/g, ' ').trim();
            if (changed) return lead + out + trail;
        }
        // Emoji/symbol prefix + known phrase
        m = s.match(/^([^\p{L}\p{N}]{1,4})\s*(.+)$/u);
        if (m && m[2].length > 1) {
            const rest = trExact(m[2], lang);
            if (rest !== null) return lead + m[1].trim() + ' ' + rest + trail;
        }
        return raw;
    }


    // b82: native confirm/alert/prompt messages in UI language
    try {
        const curLang = () => (window.I18N && I18N.currentLanguage) || localStorage.getItem('admin-language') || 'uz';
        const trMsg = m => { const l = curLang(); return (m == null || l === 'uz') ? m : String(m).split('\n').map(line => translate(line, l)).join('\n'); };
        const _confirm = window.confirm.bind(window), _alert = window.alert.bind(window), _prompt = window.prompt.bind(window);
        window.confirm = m => _confirm(trMsg(m));
        window.alert = m => _alert(trMsg(m));
        window.prompt = (m, d) => _prompt(trMsg(m), d);
    } catch (e) { /* dialogs must keep working */ }

    const originals = new WeakMap();   // text node -> original Uzbek
    const attrOriginals = new WeakMap(); // element -> {attr: original}
    let applying = false;
    const SKIP = 'script,style,code,pre,textarea,.ai-answer-text,.ai-msg.user,.ai-code-card,[data-no-i18n]';

    function translateTextNode(node, lang) {
        const parent = node.parentElement;
        if (!parent || parent.closest(SKIP)) return;
        if (!originals.has(node)) {
            const key = parent.dataset && parent.dataset.i18n;
            const uzText = key && window.I18N && I18N.languages.uz.translations[key];
            originals.set(node, uzText || node.nodeValue);
        }
        const orig = originals.get(node);
        const next = lang === 'uz' ? orig : translate(orig, lang);
        if (node.nodeValue !== next) node.nodeValue = next;
    }
    function translateAttrs(el, lang) {
        // textarea text is user data (skipped), but its placeholder is UI
        if (el.closest && el.closest(SKIP) && el.tagName !== 'TEXTAREA') return;
        let store = attrOriginals.get(el);
        if (!store) { store = {}; attrOriginals.set(el, store); }
        ['placeholder', 'title', 'aria-label', 'alt'].forEach(attr => {
            if (!el.hasAttribute || !el.hasAttribute(attr)) return;
            if (!(attr in store)) store[attr] = el.getAttribute(attr);
            const orig = store[attr];
            const next = lang === 'uz' ? orig : translate(orig, lang);
            if (el.getAttribute(attr) !== next) el.setAttribute(attr, next);
        });
        if ((el.tagName === 'INPUT') && /^(button|submit|reset)$/i.test(el.type || '') && el.value) {
            if (!('value' in store)) store.value = el.value;
            el.value = lang === 'uz' ? store.value : translate(store.value, lang);
        }
    }
    function walk(root, lang) {
        if (!root) return;
        if (root.nodeType === 3) { translateTextNode(root, lang); return; }
        if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
        const el = root.nodeType === 1 ? root : document.body;
        if (!el) return;
        if (el.closest && el.closest(SKIP) && el !== document.body) return;
        translateAttrs(el, lang);
        el.querySelectorAll && el.querySelectorAll('[placeholder],[title],[aria-label],[alt],input[type="button"],input[type="submit"]').forEach(n => translateAttrs(n, lang));
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
            acceptNode(n) {
                const p = n.parentElement;
                if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
                return /\S/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
            }
        });
        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach(n => translateTextNode(n, lang));
    }

    let origTitle = null;
    function apply() {
        const lang = (window.I18N && I18N.currentLanguage) || localStorage.getItem('admin-language') || 'uz';
        if (applying) return;
        applying = true;
        try {
            if (origTitle === null) origTitle = document.title;
            document.title = lang === 'uz' ? origTitle : translate(origTitle, lang);
            document.documentElement.lang = lang;
            walk(document.body, lang);
        } finally { applying = false; }
    }

    // b75 ping-pong guard: if some other script keeps reverting a text node
    // we translate (staff.html option fix did exactly that), the two
    // MutationObservers loop forever in microtasks and freeze the page
    // (black screen, gate timeout never fires). Cap per-node re-translations.
    const fightGuard = new WeakMap(); // node -> {count, since, mutedUntil}
    function fighting(node) {
        const now = Date.now();
        let g = fightGuard.get(node);
        if (!g) { g = { count: 0, since: now, mutedUntil: 0 }; fightGuard.set(node, g); }
        if (now < g.mutedUntil) return true;
        if (now - g.since > 1000) { g.count = 0; g.since = now; }
        if (++g.count > 8) { g.mutedUntil = now + 10000; g.count = 0; return true; }
        return false;
    }

    const observer = new MutationObserver(muts => {
        if (applying) return;
        const lang = (window.I18N && I18N.currentLanguage) || localStorage.getItem('admin-language') || 'uz';
        applying = true;
        try {
            muts.forEach(mu => {
                if (mu.type === 'characterData') {
                    // External change: new original unless it equals our translation
                    const node = mu.target;
                    const orig = originals.get(node);
                    const expected = orig !== undefined && lang !== 'uz' ? translate(orig, lang) : orig;
                    if (node.nodeValue === expected) return; // our own change
                    if (fighting(node)) return;
                    if (node.nodeValue !== orig) originals.set(node, node.nodeValue);
                    translateTextNode(node, lang);
                } else {
                    mu.addedNodes.forEach(n => walk(n, lang));
                    if (mu.type === 'attributes') translateAttrs(mu.target, lang);
                }
            });
        } catch (e) { /* never break the page */ } finally { applying = false; }
    });

    function start() {
        try { apply(); } catch (e) { /* page must stay visible */ }
        document.documentElement.classList.remove('i18n-pending');
        if (document.body) observer.observe(document.body, {
            childList: true, subtree: true, characterData: true,
            attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'alt']
        });
    }
    // Gate must release no matter what: DOMContentLoaded, load, and timeout.
    document.addEventListener('DOMContentLoaded', () => setTimeout(() =>
        document.documentElement.classList.remove('i18n-pending'), 800));
    window.addEventListener('load', () =>
        document.documentElement.classList.remove('i18n-pending'));
    window.addEventListener('error', () =>
        document.documentElement.classList.remove('i18n-pending'));
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();

    window.I18NEngine = { apply, translate, phrases: byNorm.size };
})();
