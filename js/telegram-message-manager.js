// ============================================================
// TELEGRAM MESSAGE MANAGER - XABAR O'CHIRISH MENEJERI
// 📍 Joy: js/telegram-message-manager.js
// 🎯 Vazifa: Telegram xabarlarini o'chirish UI va API
//    Davomat sahifasida tahrirlash tugmasi bosilganda ishlaydi
// ============================================================

const TelegramMessageManager = {
    // ═══════════════════════════════════════════════════════
    // STATE
    // ═══════════════════════════════════════════════════════
    _currentLock: null,
    _currentTab: null,
    _currentDate: null,
    _onSuccess: null,

    // ═══════════════════════════════════════════════════════
    // MODAL OCHISH
    // ═══════════════════════════════════════════════════════
    open({ lock, tab, date, onSuccess }) {
        if (!lock) {
            this.showToast('Lock ma\'lumoti topilmadi!', 'error');
            return;
        }

        this._currentLock = lock;
        this._currentTab = tab;
        this._currentDate = date;
        this._onSuccess = onSuccess;

        const tabName = tab === 'students' ? 'O\'quvchilar' : 'O\'qituvchi va Xodimlar';
        const dateStr = this.formatDateUz(date);

        // ⭐ Xabarlar statistikasi
        const channelMsg = lock.telegramMessageId ? 'Ha' : 'Yo\'q';
        const personalMsgs = Array.isArray(lock.personalMessages) ? lock.personalMessages.length : 0;

        // ⭐ Modal body
        const bodyHtml = `
            <p style="margin-bottom: 12px;">
                <strong>${tabName}</strong> uchun <strong>${dateStr}</strong> kungi davomat xabarlarini o'chirmoqchimisiz?
            </p>

            <div style="background: var(--bg-hover); border-radius: 10px; padding: 14px 16px; margin-bottom: 14px;">
                <div style="display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid var(--border-color);">
                    <span style="color: var(--text-muted); font-size: 0.85rem;">
                        <i class="fas fa-satellite-dish"></i> Kanal xabari:
                    </span>
                    <strong style="color: ${channelMsg === 'Ha' ? '#34c759' : '#8e8e93'};">${channelMsg}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 6px 0;">
                    <span style="color: var(--text-muted); font-size: 0.85rem;">
                        <i class="fas fa-users"></i> Shaxsiy xabarlar:
                    </span>
                    <strong style="color: ${personalMsgs > 0 ? '#34c759' : '#8e8e93'};">${personalMsgs} ta</strong>
                </div>
            </div>

            <div style="background: #fef3c7; border-left: 3px solid #ff9500; border-radius: 8px; padding: 10px 14px; font-size: 0.85rem; color: #92400e;">
                <i class="fas fa-info-circle"></i>
                <strong>Eslatma:</strong> Xabarlar o'chiriladi va davomat qayta tahrirlanadi. Keyin <strong>qayta yuborishingiz</strong> mumkin bo'ladi.
            </div>

            <div style="background: #fee2e2; border-left: 3px solid #ff3b30; border-radius: 8px; padding: 10px 14px; font-size: 0.8rem; color: #991b1b; margin-top: 10px;">
                <i class="fas fa-exclamation-triangle"></i>
                <strong>Ogohlantirish:</strong> Telegram 48 soatdan eski xabarlarni o'chirishga ruxsat bermasligi mumkin. Bunday holatda xabar o'chirilmaydi, lekin davomat qayta tahrirlanadi.
            </div>
        `;

        this.buildModal(bodyHtml, tabName);
    },

    // ═══════════════════════════════════════════════════════
    // MODAL QURISH
    // ═══════════════════════════════════════════════════════
    buildModal(bodyHtml, tabName) {
        const oldModal = document.getElementById('deleteMessagesModal');
        if (oldModal) oldModal.remove();

        const modal = document.createElement('div');
        modal.id = 'deleteMessagesModal';
        modal.className = 'modal-overlay active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 500px;">
                <div class="modal-header">
                    <h3>
                        <i class="fas fa-exclamation-triangle" style="color: #ff9500;"></i>
                        Xabarlarni o'chirish
                    </h3>
                    <button class="modal-close" type="button" id="tmCloseBtn">×</button>
                </div>

                <div id="tmBody" style="padding: 8px 0 20px; color: var(--text-secondary); font-size: 0.9rem; line-height: 1.6;">
                    ${bodyHtml}
                </div>

                <div class="modal-footer" style="border-top: none;">
                    <button type="button" class="btn-secondary" id="tmCancelBtn">Bekor qilish</button>
                    <button type="button" class="btn-danger" id="tmConfirmBtn">
                        <i class="fas fa-trash"></i> O'chirish va tahrirlash
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // ⭐ Event listeners
        document.getElementById('tmCloseBtn').addEventListener('click', () => this.close());
        document.getElementById('tmCancelBtn').addEventListener('click', () => this.close());
        document.getElementById('tmConfirmBtn').addEventListener('click', () => this.confirm());

        // ⭐ Overlay click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.close();
        });

        // ⭐ ESC
        document.addEventListener('keydown', this._escHandler = (e) => {
            if (e.key === 'Escape') this.close();
        });

        console.log('📦 Telegram Message Manager modal ochildi:', tabName);
    },

    // ═══════════════════════════════════════════════════════
    // TASDIQLASH — O'CHIRISH
    // ═══════════════════════════════════════════════════════
    async confirm() {
        const confirmBtn = document.getElementById('tmConfirmBtn');
        if (!confirmBtn) return;

        const originalHtml = confirmBtn.innerHTML;
        confirmBtn.disabled = true;
        confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> O\'chirilmoqda...';

        try {
            const token = Auth.getToken();
            const response = await fetch(`${API.baseURL}/api/attendances/unlock`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    date: this._currentDate,
                    lockType: this._currentTab
                })
            });

            const data = await response.json();

            this.close();

            if (data.success) {
                this.showResultModal({
                    tabName: this._currentTab === 'students' ? 'O\'quvchilar' : 'O\'qituvchi va Xodimlar',
                    success: true,
                    details: {
                        channelDeleted: data.groupMessageDeleted,
                        studentsDeleted: data.personalMessagesDeleted || 0,
                        studentsFailed: data.personalMessagesFailed || 0,
                        alreadyDeleted: data.personalMessagesAlreadyDeleted || 0,
                        blocked: data.personalMessagesBlocked || 0
                    }
                });

                // ⭐ Callback
                if (typeof this._onSuccess === 'function') {
                    await this._onSuccess();
                }
            } else {
                this.showToast(data.message || 'Xatolik!', 'error');
            }

        } catch (error) {
            console.error('❌ Confirm xatosi:', error);
            this.close();
            this.showToast('Tarmoq xatosi!', 'error');
        } finally {
            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.innerHTML = originalHtml;
            }
        }
    },

    // ═══════════════════════════════════════════════════════
    // NATIJA MODAL
    // ═══════════════════════════════════════════════════════
    showResultModal({ tabName, success, details }) {
        const oldModal = document.getElementById('deleteResultModal');
        if (oldModal) oldModal.remove();

        const { channelDeleted, studentsDeleted, studentsFailed, alreadyDeleted, blocked } = details;

        let detailsList = [];
        if (channelDeleted) detailsList.push('📢 Kanal xabari o\'chirildi');
        if (studentsDeleted > 0) detailsList.push(`👥 ${studentsDeleted} ta shaxsiy xabar o'chirildi`);
        if (alreadyDeleted > 0) detailsList.push(`♻️ ${alreadyDeleted} ta allaqachon o'chirilgan`);
        if (studentsFailed > 0) detailsList.push(`⚠️ ${studentsFailed} ta o'chirilmadi`);
        if (blocked > 0) detailsList.push(`🚫 ${blocked} ta bot bloklangan`);

        const modal = document.createElement('div');
        modal.id = 'deleteResultModal';
        modal.className = 'modal-overlay active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 500px;">
                <div class="modal-header">
                    <h3>
                        <i class="fas ${success ? 'fa-check-circle' : 'fa-exclamation-circle'}" style="color: ${success ? '#34c759' : '#ff3b30'};"></i>
                        ${success ? 'Muvaffaqiyatli' : 'Xatolik'}
                    </h3>
                    <button class="modal-close" type="button" id="trCloseBtn">×</button>
                </div>

                <div style="padding: 8px 0 20px;">
                    <p style="margin-bottom: 12px;">
                        <strong>${tabName}</strong> — <strong>${this.formatDateUz(this._currentDate)}</strong>
                    </p>

                    <div style="background: var(--bg-hover); border-radius: 10px; padding: 14px 16px;">
                        ${detailsList.length === 0 
                            ? `<p style="color: var(--text-muted); text-align: center;">Hech qanday xabar topilmadi</p>`
                            : detailsList.map(d => `<div style="padding: 6px 0; font-size: 0.9rem;">${d}</div>`).join('')
                        }
                    </div>

                    ${success ? `
                        <div style="background: #d1fae5; border-radius: 8px; padding: 10px 14px; margin-top: 14px; font-size: 0.85rem; color: #065f46;">
                            <i class="fas fa-check-circle"></i>
                            <strong>Endi</strong> davomatni tahrirlashingiz va <strong>qayta yuborishingiz</strong> mumkin.
                        </div>
                    ` : ''}
                </div>

                <div class="modal-footer" style="border-top: none;">
                    <button type="button" class="btn-primary" id="trOkBtn">
                        <i class="fas fa-check"></i> Tushunarli
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        document.getElementById('trCloseBtn').addEventListener('click', () => this.closeResultModal());
        document.getElementById('trOkBtn').addEventListener('click', () => this.closeResultModal());

        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.closeResultModal();
        });

        document.addEventListener('keydown', this._escHandler2 = (e) => {
            if (e.key === 'Escape') this.closeResultModal();
        });
    },

    // ═══════════════════════════════════════════════════════
    // YOPISH
    // ═══════════════════════════════════════════════════════
    close() {
        const modal = document.getElementById('deleteMessagesModal');
        if (modal) modal.remove();

        if (this._escHandler) {
            document.removeEventListener('keydown', this._escHandler);
            this._escHandler = null;
        }

        this._currentLock = null;
        this._currentTab = null;
        this._currentDate = null;
        this._onSuccess = null;
    },

    closeResultModal() {
        const modal = document.getElementById('deleteResultModal');
        if (modal) modal.remove();

        if (this._escHandler2) {
            document.removeEventListener('keydown', this._escHandler2);
            this._escHandler2 = null;
        }
    },

    // ═══════════════════════════════════════════════════════
    // SHAXSIY XABARNI O'CHIRISH (bitta)
    // ═══════════════════════════════════════════════════════
    async deleteSingleMessage({ telegramId, messageId, token, botToken }) {
        try {
            const response = await fetch(`${API.baseURL}/api/telegram/delete-message`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    telegramId,
                    messageId,
                    botToken
                })
            });

            return await response.json();
        } catch (error) {
            console.error('❌ Delete single xatosi:', error);
            return { success: false, error: error.message };
        }
    },

    // ═══════════════════════════════════════════════════════
    // YORDAMCHI
    // ═══════════════════════════════════════════════════════
    formatDateUz(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('uz-UZ', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).replace(/\//g, '.');
    },

    showToast(msg, type = 'error') {
        document.querySelectorAll('.tmm-toast').forEach(t => t.remove());

        const colors = {
            error: { bg: '#fef2f2', border: '#fecaca', color: '#dc2626', icon: 'fa-exclamation-circle' },
            success: { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46', icon: 'fa-check-circle' },
            info: { bg: '#eff6ff', border: '#bfdbfe', color: '#1e40af', icon: 'fa-info-circle' }
        };
        const c = colors[type] || colors.error;

        const div = document.createElement('div');
        div.className = 'tmm-toast';
        div.style.cssText = `
            position: fixed; top: 20px; right: 20px; z-index: 999999;
            padding: 14px 18px; background: ${c.bg};
            border: 1px solid ${c.border}; border-radius: 10px;
            color: ${c.color}; max-width: 400px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.12);
            display: flex; align-items: center; gap: 10px;
            font-size: 0.85rem; font-family: 'Inter', sans-serif;
            white-space: pre-line;
        `;
        div.innerHTML = `
            <i class="fas ${c.icon}"></i>
            <span style="flex:1;word-break:break-word;">${msg}</span>
            <button onclick="this.parentElement.remove()" style="background:none;border:none;color:${c.color};cursor:pointer;font-size:1.1rem;padding:0 4px;">×</button>
        `;
        document.body.appendChild(div);

        setTimeout(() => {
            if (div.parentElement) {
                div.style.opacity = '0';
                div.style.transition = 'opacity 0.3s ease';
                setTimeout(() => div.remove(), 300);
            }
        }, type === 'success' ? 3000 : 5000);
    }
};

// ═══════════════════════════════════════════════════════════
// GLOBAL EXPORT
// ═══════════════════════════════════════════════════════════
window.TelegramMessageManager = TelegramMessageManager;

console.log('✅ telegram-message-manager.js yuklandi (Frontend)');
