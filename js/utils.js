// ============================================================
// UTILS - YORDAMCHI FUNKSIYALAR (TO'LIQ + QARZLAR VA TAYMER)
// ============================================================

const Utils = {
    _countdownTimer: null,
    _lastDueSyncAt: 0,
    TASHKENT_OFFSET_MS: 5 * 60 * 60 * 1000,

    // ============================================================
    // PULNI FORMATLASH
    // ============================================================
    formatMoney(amount, currency = 'UZS') {
        if (amount === undefined || amount === null) return '0 ' + this.getCurrencySymbol(currency);
        const num = typeof amount === 'string' ? parseFloat(amount) : amount;
        if (isNaN(num)) return '0 ' + this.getCurrencySymbol(currency);

        const formatter = new Intl.NumberFormat('uz-UZ', {
            style: 'decimal',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        });

        return formatter.format(Math.round(num)) + ' ' + this.getCurrencySymbol(currency);
    },

    getCurrencySymbol(currency) {
        const symbols = {
            'UZS': 'so\'m', 'USD': '$', 'EUR': '€', 'RUB': '₽',
            'GBP': '£', 'CNY': '¥', 'JPY': '¥', 'KRW': '₩',
            'TRY': '₺', 'INR': '₹'
        };
        return symbols[currency] || currency;
    },

    getCurrencies() {
        return [
            { code: 'UZS', name: 'O\'zbek so\'mi', symbol: 'so\'m' },
            { code: 'USD', name: 'AQSH dollari', symbol: '$' },
            { code: 'EUR', name: 'Yevro', symbol: '€' },
            { code: 'RUB', name: 'Rossiya rubli', symbol: '₽' },
            { code: 'GBP', name: 'Britaniya funti', symbol: '£' },
            { code: 'CNY', name: 'Xitoy yuani', symbol: '¥' },
            { code: 'JPY', name: 'Yapon iyenasi', symbol: '¥' },
            { code: 'KRW', name: 'Koreya voni', symbol: '₩' },
            { code: 'TRY', name: 'Turk lirasi', symbol: '₺' },
            { code: 'INR', name: 'Hind rupiyasi', symbol: '₹' }
        ];
    },

    parseMoney(value) {
        if (typeof value === 'number') return value;
        if (typeof value === 'string') {
            const cleaned = value.replace(/[^0-9]/g, '');
            return parseInt(cleaned, 10) || 0;
        }
        return 0;
    },

    formatDate(date) {
        if (!date) return '-';
        const d = new Date(date);
        if (isNaN(d.getTime())) return '-';
        return d.toLocaleDateString('uz', {
            timeZone: 'Asia/Tashkent',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    },

    formatDateTimeTashkent(date) {
        if (!date) return '-';
        const d = new Date(date);
        if (isNaN(d.getTime())) return '-';
        const t = new Date(d.getTime() + this.TASHKENT_OFFSET_MS);
        const pad = (n) => String(n).padStart(2, '0');
        return `${pad(t.getUTCDate())}.${pad(t.getUTCMonth() + 1)}.${t.getUTCFullYear()} ${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:${pad(t.getUTCSeconds())}`;
    },

    formatTime(time) {
        if (!time) return '-';
        return time;
    },

    calculateAge(birthDate) {
        if (!birthDate) return '-';
        const today = new Date();
        const birth = new Date(birthDate);
        let age = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
            age--;
        }
        return age;
    },

    formatStatus(status) {
        const map = {
            'active': '✅ Faol',
            'inactive': '⛔ Faol emas',
            'blocked': '🚫 Bloklangan',
            'frozen': '❄️ Muzlatilgan',
            'present': '✅ Keldi',
            'absent': '❌ Kelmadi',
            'absent_reason': '⚠️ Sababli',
            'paid': '✅ To\'langan',
            'pending': '⏳ Kutilmoqda',
            'unpaid': '❌ To\'lanmagan',
            'partial': '⏳ Qisman to\'langan'
        };
        return map[status] || status;
    },

    getStatusClass(status) {
        const map = {
            'active': 'active',
            'inactive': 'inactive',
            'blocked': 'blocked',
            'frozen': 'frozen',
            'present': 'present',
            'absent': 'absent',
            'absent_reason': 'absent-reason',
            'paid': 'paid',
            'pending': 'pending',
            'unpaid': 'unpaid',
            'partial': 'pending'
        };
        return map[status] || 'inactive';
    },

    getDays() {
        return ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
    },

    getShortDays() {
        return ['Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan', 'Yak'];
    },

    // ============================================================
    // TO'LOV REJASI VA JONLI TAYMER FUNKSIYALARI (Toshkent UTC+5)
    // ============================================================
    formatPaymentTypeLabel(type, role = 'staff') {
        const isStudent = role === 'student';
        if (type === 'daily') {
            return isStudent ? 'Kunlik to\'laydi' : 'Kunlik oladi';
        }
        if (type === 'monthly_advance') {
            return isStudent ? 'Oylik (oldindan / oy boshida)' : 'Oylik oladi, oldindan (oy boshida)';
        }
        return isStudent ? 'Oylik (oy oxirida)' : 'Oylik oladi, oy oxirida';
    },

    toLocalDateTimeInputValue(val) {
        const d = val ? new Date(val) : new Date();
        if (isNaN(d.getTime())) return '';
        const t = new Date(d.getTime() + this.TASHKENT_OFFSET_MS);
        const pad = (n) => String(n).padStart(2, '0');
        return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}T${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:${pad(t.getUTCSeconds())}`;
    },

    tashkentInputToIso(val) {
        if (!val || typeof val !== 'string') return null;
        const m = val.trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
        if (!m) {
            const parsed = new Date(val);
            return isNaN(parsed.getTime()) ? null : parsed.toISOString();
        }
        const y = Number(m[1]);
        const mo = Number(m[2]) - 1;
        const day = Number(m[3]);
        const hh = Number(m[4]);
        const mm = Number(m[5]);
        const ss = Number(m[6] || 0);
        const utcMs = Date.UTC(y, mo, day, hh, mm, ss) - this.TASHKENT_OFFSET_MS;
        return new Date(utcMs).toISOString();
    },

    formatCountdown(targetIso, entityStatus = 'active', mode = 'compact') {
        if (entityStatus && entityStatus !== 'active') {
            return {
                text: 'To\'xtatilgan',
                paused: true,
                due: false,
                unset: false
            };
        }
        if (!targetIso) {
            return {
                text: 'Belgilanmagan',
                paused: false,
                due: false,
                unset: true
            };
        }

        const targetMs = new Date(targetIso).getTime();
        if (isNaN(targetMs)) {
            return { text: 'Belgilanmagan', paused: false, due: false, unset: true };
        }

        const diffMs = targetMs - Date.now();
        if (diffMs <= 0) {
            return {
                text: mode === 'full' ? '0 kun 00 soat 00 daqiqa 00 soniya (Vaqti keldi)' : '00:00:00 (Vaqti keldi)',
                paused: false,
                due: true,
                unset: false
            };
        }

        const totalSec = Math.floor(diffMs / 1000);
        const days = Math.floor(totalSec / 86400);
        const hours = Math.floor((totalSec % 86400) / 3600);
        const minutes = Math.floor((totalSec % 3600) / 60);
        const seconds = totalSec % 60;
        const pad = (n) => String(n).padStart(2, '0');

        if (mode === 'full') {
            return {
                text: `${days} kun ${pad(hours)} soat ${pad(minutes)} daqiqa ${pad(seconds)} soniya`,
                paused: false,
                due: false,
                unset: false
            };
        }

        const compact = days > 0
            ? `${days}k ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
            : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

        return {
            text: compact,
            paused: false,
            due: false,
            unset: false
        };
    },

    injectDebtStyles() {
        if (document.getElementById('debtSystemStyles')) return;
        const style = document.createElement('style');
        style.id = 'debtSystemStyles';
        style.textContent = `
            /* Panel burchagidagi qarz badge */
            .panel-debt-corner-badge {
                display: none;
                align-items: center;
                gap: 6px;
                padding: 6px 12px;
                border-radius: 999px;
                border: 1px solid rgba(255, 59, 48, 0.45);
                background: linear-gradient(180deg, #ff5b52 0%, #d92d20 100%);
                color: #ffffff;
                font-size: 0.78rem;
                font-weight: 700;
                cursor: pointer;
                box-shadow: 0 2px 8px rgba(217, 45, 32, 0.35);
                white-space: nowrap;
                font-family: inherit;
                transition: filter 0.15s ease;
            }
            .panel-debt-corner-badge.visible {
                display: inline-flex;
            }
            .panel-debt-corner-badge:hover {
                filter: brightness(1.06);
            }
            .panel-debt-corner-badge.filter-active {
                box-shadow: 0 0 0 3px rgba(255, 59, 48, 0.35), 0 2px 8px rgba(217, 45, 32, 0.4);
            }
            .panel-debt-corner-badge .debt-badge-count {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                min-width: 22px;
                height: 22px;
                padding: 0 6px;
                border-radius: 999px;
                background: #ffffff;
                color: #d92d20;
                font-size: 0.76rem;
                font-weight: 800;
            }
            @media (max-width: 640px) {
                .panel-debt-corner-badge .debt-badge-label {
                    display: none;
                }
                .panel-debt-corner-badge {
                    padding: 5px 9px;
                }
            }

            /* Jadval qatoridagi qarz belgisi */
            .row-debt-badge {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 3px 9px;
                border-radius: 999px;
                background: rgba(255, 59, 48, 0.14);
                color: #dc2626;
                border: 1px solid rgba(255, 59, 48, 0.35);
                font-size: 0.72rem;
                font-weight: 700;
                white-space: nowrap;
            }
            [data-theme="dark"] .row-debt-badge {
                background: rgba(255, 59, 48, 0.2);
                color: #ff6b6b;
            }
            .row-debt-clear {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 3px 9px;
                border-radius: 999px;
                background: rgba(52, 199, 89, 0.12);
                color: #16a34a;
                border: 1px solid rgba(52, 199, 89, 0.3);
                font-size: 0.72rem;
                font-weight: 600;
                white-space: nowrap;
            }
            [data-theme="dark"] .row-debt-clear {
                color: #4ade80;
            }

            /* Jonli taymer pill */
            .live-countdown-pill {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 4px 10px;
                border-radius: 8px;
                background: var(--bg-hover, rgba(128,128,128,0.1));
                border: 1px solid var(--border-color);
                font-size: 0.76rem;
                font-weight: 600;
                font-variant-numeric: tabular-nums;
                color: var(--text-primary);
                white-space: nowrap;
            }
            .live-countdown-pill.paused {
                color: var(--text-muted);
                opacity: 0.8;
            }
            .live-countdown-pill.due {
                background: rgba(255, 149, 0, 0.15);
                border-color: rgba(255, 149, 0, 0.4);
                color: #d97706;
            }
            [data-theme="dark"] .live-countdown-pill.due {
                color: #fbbf24;
            }

            /* Profil ogohlantirish banneri */
            .debt-warning-banner {
                display: none;
                align-items: center;
                justify-content: space-between;
                gap: 14px;
                flex-wrap: wrap;
                padding: 14px 18px;
                margin-bottom: 18px;
                border-radius: 12px;
                background: linear-gradient(135deg, rgba(255, 59, 48, 0.12) 0%, rgba(255, 149, 0, 0.1) 100%);
                border: 1px solid rgba(255, 59, 48, 0.4);
                color: var(--text-primary);
            }
            .debt-warning-banner.visible {
                display: flex;
            }
            .debt-warning-left {
                display: flex;
                align-items: center;
                gap: 12px;
                min-width: 0;
                flex: 1;
            }
            .debt-warning-icon {
                width: 40px;
                height: 40px;
                border-radius: 10px;
                background: rgba(255, 59, 48, 0.18);
                color: #ff3b30;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 1.15rem;
                flex-shrink: 0;
            }
            .debt-warning-title {
                font-weight: 700;
                font-size: 0.92rem;
                color: #dc2626;
                margin-bottom: 2px;
            }
            [data-theme="dark"] .debt-warning-title {
                color: #ff6b6b;
            }
            .debt-warning-sub {
                font-size: 0.8rem;
                color: var(--text-secondary);
            }
            .btn-go-debts {
                padding: 8px 16px;
                border-radius: 8px;
                border: 1px solid #b42318;
                background: linear-gradient(180deg, #ff6b61 0%, #d92d20 100%);
                color: #ffffff;
                font-size: 0.8rem;
                font-weight: 600;
                cursor: pointer;
                font-family: inherit;
                white-space: nowrap;
            }

            /* Profil qarzlar ro'yxati */
            .debts-section-card {
                background: var(--g-card-bg, var(--bg-card));
                border-radius: 12px;
                padding: 20px 24px;
                border: 1px solid var(--g-card-border, var(--border-color));
                box-shadow: var(--g-card-shadow, none);
                margin-bottom: 20px;
            }
            .debts-section-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                margin-bottom: 14px;
                flex-wrap: wrap;
            }
            .debts-section-title {
                font-size: 0.95rem;
                font-weight: 700;
                color: var(--text-primary);
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .debts-list {
                display: flex;
                flex-direction: column;
                gap: 10px;
                max-height: 360px;
                overflow-y: auto;
            }
            .debt-item-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                padding: 12px 16px;
                border-radius: 10px;
                background: var(--bg-hover);
                border: 1px solid var(--border-color);
                border-left: 4px solid #ff3b30;
                flex-wrap: wrap;
            }
            .debt-item-row.partial {
                border-left-color: #ff9500;
            }
            .debt-item-row.paid {
                border-left-color: #34c759;
                opacity: 0.8;
            }
            .debt-item-info {
                display: flex;
                flex-direction: column;
                gap: 4px;
                min-width: 0;
                flex: 1;
            }
            .debt-item-amount {
                font-size: 0.95rem;
                font-weight: 700;
                color: var(--text-primary);
            }
            .debt-item-meta {
                font-size: 0.75rem;
                color: var(--text-muted);
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
            }
            .debt-item-actions {
                display: flex;
                align-items: center;
                gap: 10px;
                flex-shrink: 0;
            }
            .btn-pay-debt {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 8px 16px;
                border-radius: 8px;
                border: 1px solid #14883f;
                background: linear-gradient(180deg, #46d783 0%, #1ba34f 100%);
                color: #ffffff;
                font-size: 0.8rem;
                font-weight: 700;
                cursor: pointer;
                font-family: inherit;
                white-space: nowrap;
            }
            .btn-pay-debt:disabled {
                opacity: 0.6;
                cursor: not-allowed;
            }
            .profile-schedule-box {
                padding: 16px 20px;
                background: var(--g-soft-bg, var(--bg-hover));
                border-radius: 10px;
                border: 1px solid var(--g-card-border, var(--border-color));
                margin-bottom: 16px;
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
                gap: 12px;
            }
            .profile-schedule-item .ps-label {
                font-size: 0.68rem;
                text-transform: uppercase;
                letter-spacing: 0.4px;
                color: var(--text-muted);
                font-weight: 600;
                margin-bottom: 4px;
            }
            .profile-schedule-item .ps-value {
                font-size: 0.9rem;
                font-weight: 700;
                color: var(--text-primary);
            }
        `;
        document.head.appendChild(style);
    },

    startCountdownLoop(onDueCallback = null) {
        this.injectDebtStyles();
        if (this._countdownTimer) {
            clearInterval(this._countdownTimer);
            this._countdownTimer = null;
        }

        const tick = () => {
            let triggeredDue = false;
            document.querySelectorAll('[data-countdown-target]').forEach(el => {
                const target = el.getAttribute('data-countdown-target') || '';
                const status = el.getAttribute('data-countdown-status') || 'active';
                const mode = el.getAttribute('data-countdown-mode') || 'compact';
                const res = this.formatCountdown(target, status, mode);
                el.textContent = res.text;
                el.classList.toggle('paused', !!res.paused);
                el.classList.toggle('due', !!res.due);

                if (res.due && status === 'active') {
                    triggeredDue = true;
                }
            });

            if (triggeredDue && typeof onDueCallback === 'function') {
                const now = Date.now();
                if (now - this._lastDueSyncAt > 10000) {
                    this._lastDueSyncAt = now;
                    setTimeout(() => onDueCallback(), 1500);
                }
            }
        };

        tick();
        this._countdownTimer = setInterval(tick, 1000);
    },

    stopCountdownLoop() {
        if (this._countdownTimer) {
            clearInterval(this._countdownTimer);
            this._countdownTimer = null;
        }
    }
};

console.log('✅ utils.js yuklandi (To\'liq + Qarzlar/Taymer)');
