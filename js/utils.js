// ============================================================
// TO'LOV USULLARI — yagona ro'yxat (Paymentsdagi bilan bir xil:
// qiymat/nom/tartib). Barcha to'lov selectlari shundan oladi.
// ============================================================
window.CludePaymentMethods = [
    { id: 'cash', name: 'Naqd pul' },
    { id: 'click', name: 'Click' },
    { id: 'paynet', name: 'Paynet' },
    { id: 'payme', name: 'Payme' },
    { id: 'uzum', name: 'Uzum' },
    { id: 'uzcard', name: 'Uzcard' },
    { id: 'humo', name: 'Humo' },
    { id: 'visa', name: 'Visa' },
    { id: 'mastercard', name: 'Mastercard' },
    { id: 'applepay', name: 'Apple Pay' },
    { id: 'googlepay', name: 'Google Pay' },
    { id: 'other', name: 'Boshqa' }
];
window.paymentMethodOptionsHtml = function (selected) {
    return window.CludePaymentMethods.map(function (m) {
        return '<option value="' + m.id + '"' + (m.id === selected ? ' selected' : '') + '>' + m.name + '</option>';
    }).join('');
};

// ============================================================
// Number input ustida sichqoncha g'ildiragi aylantirilsa brauzer
// qiymatni o'zi kamaytirib/oshirib yuboradi (100000 -> 99990).
// Fokusdagi number inputda wheel bo'lsa fokusni olib tashlaymiz:
// sahifa scroll bo'laveradi, summa esa o'zgarmaydi.
// ============================================================
document.addEventListener('wheel', function () {
    const el = document.activeElement;
    if (el && el.tagName === 'INPUT' && el.type === 'number') {
        el.blur();
    }
}, { passive: true, capture: true });

// ============================================================
// UTILS - YORDAMCHI FUNKSIYALAR (TO'LIQ + QARZLAR VA TAYMER v2.0)
// ⭐ Server vaqti sinxronizatsiyasi (brauzer/server soat farqi yo'q)
// ⭐ Vaqti kelganda avtomatik qayta yuklash (overlapping himoyasi bilan)
// ============================================================

const Utils = {
    _countdownTimer: null,
    _lastDueSyncAt: 0,
    _isSyncingDue: false,
    _serverTimeOffsetMs: 0,

    syncServerTime(serverNowIso) {
        if (!serverNowIso) return;
        const serverMs = new Date(serverNowIso).getTime();
        if (!isNaN(serverMs)) {
            this._serverTimeOffsetMs = serverMs - Date.now();
        }
    },

    getNowMs() {
        return Date.now() + (this._serverTimeOffsetMs || 0);
    },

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
        const months = ['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
        return `${d.getDate()}-${months[d.getMonth()]}, ${d.getFullYear()}`;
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
    // TO'LOV REJASI VA JONLI TAYMER FUNKSIYALARI
    // ============================================================
    formatPaymentTypeLabel(type, role = 'staff') {
        const isStudent = role === 'student';
        if (type === 'daily') {
            return isStudent ? 'Kunlik to\'laydi' : 'Kunlik oladi';
        }
        if (type === 'monthly_advance') {
            return isStudent ? 'Oylik (oldindan / oy boshida)' : 'Oylik oladi (oldindan / oy boshida)';
        }
        return isStudent ? 'Oylik (oy oxirida)' : 'Oylik oladi (oy oxirida)';
    },

    toLocalDateTimeInputValue(val) {
        if (!val) return '';
        const d = new Date(val);
        if (isNaN(d.getTime())) return '';
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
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

        const diffMs = targetMs - this.getNowMs();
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
                overflow-wrap: normal;
                flex-shrink: 0;
                box-sizing: border-box;
                line-height: 1.35;
            }
            /* Jadvalda taymer/qarz siqilib ketmasin: ustun kengayadi,
               tor ekranda jadval gorizontal scroll bo'ladi */
            .data-table td:has(> .live-countdown-pill),
            .staff-table td:has(.live-countdown-pill) {
                min-width: 152px;
                white-space: nowrap;
            }
            .data-table td:has(> .row-debt-badge),
            .data-table td:has(> .row-debt-clear) {
                min-width: 168px;
                white-space: nowrap;
            }
            .row-debt-badge, .row-debt-clear { flex-shrink: 0; }
            /* Profilda (katak ichida) taymer qatorga bo'linishi mumkin */
            .profile-container .live-countdown-pill,
            .profile-schedule-item .live-countdown-pill {
                white-space: normal;
                overflow-wrap: anywhere;
                max-width: 100%;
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
            .profile-schedule-item { min-width: 0; overflow: hidden; box-sizing: border-box; }
            .profile-schedule-item .ps-label { overflow-wrap: anywhere; }
            .profile-schedule-item .ps-value {
                font-size: 0.9rem;
                font-weight: 700;
                color: var(--text-primary);
                overflow-wrap: anywhere;
                min-width: 0;
                max-width: 100%;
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

            if (triggeredDue && typeof onDueCallback === 'function' && !this._isSyncingDue) {
                const now = Date.now();
                if (now - this._lastDueSyncAt > 4000) {
                    this._lastDueSyncAt = now;
                    this._isSyncingDue = true;
                    setTimeout(async () => {
                        try {
                            await onDueCallback();
                        } finally {
                            this._isSyncingDue = false;
                        }
                    }, 500);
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

console.log('✅ utils.js yuklandi (v2.0 — Server Time Sync + Qarzlar/Taymer)');

// ============================================================
// DAVOMAT MUZLATISH — keyingi darsgacha tahrirlash (umumiy)
// Yuborilgach davomat muzlaydi; Tahrirlash faqat keyingi dars
// boshlanguncha (server lockka editDeadline yozadi), keyin
// tugma yo'qoladi (to'liq muzlash).
// ============================================================
window.attLockInfo = function (lock) {
    if (!lock) return null;
    const sentRaw = lock.sentAt || lock.sentat || lock.lockedAt || lock.lockedat || lock.createdAt || lock.createdat;
    const sent = sentRaw ? new Date(sentRaw) : null;
    const sentValid = sent && !isNaN(sent.getTime());
    let deadline = lock.editDeadline ? new Date(lock.editDeadline) : null;
    if (deadline && isNaN(deadline.getTime())) deadline = null;
    // Eski lock (deadline yo'q): server keyingi darsni hisoblab beradi;
    // bermasa canEdit server qiymatiga tayanadi.
    const remainingMs = deadline ? Math.max(0, deadline.getTime() - Date.now()) : null;
    const canEdit = typeof lock.canEdit === 'boolean'
        ? (lock.canEdit && (!deadline || remainingMs > 0))
        : (deadline ? remainingMs > 0 : true);
    let remainingText = '';
    if (remainingMs !== null && remainingMs > 0) {
        const totalMin = Math.ceil(remainingMs / 60000);
        const h = Math.floor(totalMin / 60);
        const m = totalMin % 60;
        remainingText = h > 0 ? `${h} soat ${m} daqiqa` : `${m} daqiqa`;
    }
    let deadlineText = lock.editDeadlineText || '';
    if (!deadlineText && deadline) {
        const p = {};
        new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit',
            hour: '2-digit', minute: '2-digit', hour12: false
        }).formatToParts(deadline).forEach(x => { p[x.type] = x.value; });
        deadlineText = `${p.day}.${p.month} ${p.hour}:${p.minute}`;
    }
    return {
        sentAt: sentValid ? sent : null,
        deadline,
        deadlineText,
        remainingMs,
        remainingText,
        canEdit,
        expired: !!deadline && remainingMs <= 0
    };
};
// Banner yozuvi: "Keyingi darsgacha tahrirlash mumkin (DD.MM HH:MM gacha)"
window.attLockDeadlineText = function (lock) {
    const info = window.attLockInfo(lock);
    if (!info || !info.deadlineText) return 'Keyingi darsgacha tahrirlash mumkin.';
    return `Keyingi darsgacha tahrirlash mumkin (${info.deadlineText} gacha).`;
};
window.attLockWarnText = function (lock) {
    const info = window.attLockInfo(lock);
    const until = info && info.deadlineText ? ` (${info.deadlineText} gacha)` : '';
    const left = info && info.remainingText ? `\n⏳ Tahrirlash uchun qolgan vaqt: ${info.remainingText}.` : '';
    return 'Diqqat! Tahrirlashni bosangiz Telegramdagi yuborilgan xabarlar o\'chiriladi va davomat qayta tahrirlash uchun ochiladi.\n\n' +
        `Davomatni tahrirlab qayta yuborish faqat keyingi darsgacha${until} mumkin. Keyingi dars boshlangach davomat to'liq muzlaydi va Tahrirlash tugmasi yo'qoladi.` +
        left + '\n\nDavom etasizmi?';
};
