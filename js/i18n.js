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
        "yil": ["лет", "years"], "soat": ["часов", "hours"], "daqiqa": ["минут", "minutes"], "soniya": ["секунд", "seconds"],
        "oldin": ["назад", "ago"], "keyin": ["через", "in"], "hozir": ["сейчас", "now"],
        "Bugun": ["Сегодня", "Today"], "Kecha": ["Вчера", "Yesterday"], "Ertaga": ["Завтра", "Tomorrow"],
        "Hozir faol": ["Активно сейчас", "Active now"], "Joriy": ["Текущее", "Current"],
        "Qurilmalar": ["Устройства", "Devices"], "Barchasini tugatish": ["Завершить все", "End all sessions"],
        "Tugatish": ["Завершить", "End session"], "Boshqa qurilmalar": ["Другие устройства", "Other devices"],
        "Boshqa qurilmalar mavjud emas": ["Других устройств нет", "No other devices"],
        "Sizning hisobingizga ulangan qurilmalar": ["Устройства, подключённые к вашему аккаунту", "Devices connected to your account"],
        "Kirish": ["Войти", "Log in"], "Chiqish": ["Выйти", "Log out"],
        "Tasdiqlash": ["Подтвердить", "Confirm"], "Davom ettirish": ["Продолжить", "Continue"],
        "Manbalar": ["Источники", "Sources"], "Bajarildi": ["Выполнено", "Done"],
        "Ishlayapman...": ["Работаю...", "Working..."], "Reja tuzayapman...": ["Составляю план...", "Making a plan..."],
        "Thinking...": ["Thinking...", "Thinking..."],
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
        "Qulfni ochish": ["Разблокировать", "Unlock"], "Qulflangan": ["Заблокировано", "Locked"],
        "Bugun dars yo'q": ["Сегодня нет урока", "No lesson today"],
        "Bugun ish yo'q": ["Сегодня нет работы", "No work today"],
        "Dars yo'q": ["Нет урока", "No lesson"], "Ish yo'q": ["Нет работы", "No work"],
        "Dam olish kuni": ["Выходной день", "Day off"],
        "Bugun dars kuni emas": ["Сегодня не учебный день", "Today is not a class day"],
        "Bugun ish kuni emas": ["Сегодня не рабочий день", "Today is not a work day"],
        "dars kuni emas": ["не учебный день", "not a class day"],
        "ish kuni emas": ["не рабочий день", "not a work day"],
        "Toggle theme": ["Сменить тему", "Toggle theme"], "Menu": ["Меню", "Menu"]
    };
    Object.keys(EXTRA).forEach(k => { byNorm.set(norm(k), { ru: EXTRA[k][0], en: EXTRA[k][1] }); });

    // Template phrases containing {} -> regex
    const templates = [];
    byNorm.forEach((v, k) => {
        if (k.includes('{}')) {
            const rx = new RegExp('^' + k.split('{}').map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$');
            templates.push({ rx, v });
        }
    });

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

        for (const t of templates) {
            const m = s.match(t.rx);
            if (m) {
                let out = t.v[lang] || s, i = 1;
                out = out.replace(/\{\}/g, () => translate(m[i++] || '', lang).trim());
                return lead + out + trail;
            }
        }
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
        if (/[•|/]/.test(s) && s.length < 120) {
            const parts = s.split(/\s*([•|/])\s*/);
            let changed = false;
            const out = parts.map(p => {
                if (/^[•|/]$/.test(p)) return ' ' + p + ' ';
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
        if (el.closest && el.closest(SKIP)) return;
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
