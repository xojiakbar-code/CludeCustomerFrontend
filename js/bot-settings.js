// ============================================================
// BOT SETTINGS - STAFF VA TEACHER UCHUN BOT SOZLAMALARI
// ⭐ Formada bot token + kanal ID + parol
// ⭐ 3 tasini birga saqlaydi
// ⭐ Bot token shifrlangan holda saqlanadi
// ============================================================

const BotSettings = {
    // ═══════════════════════════════════════════════════════
    // STAFF UCHUN
    // ═══════════════════════════════════════════════════════
    renderStaffBotFields(containerId, existingData = null) {
        const container = document.getElementById(containerId);
        if (!container) {
            console.warn('⚠️ Bot settings container topilmadi:', containerId);
            return;
        }

        container.innerHTML = `
            <div class="bot-settings-section">
                <div class="bot-settings-title">
                    <i class="fas fa-robot"></i>
                    <span>Telegram Bot sozlamalari</span>
                    <span class="bot-settings-badge ${existingData?.verified ? 'verified' : 'not-verified'}">
                        ${existingData?.verified ? '✅ Ulangan' : '⚠️ Sozlanmagan'}
                    </span>
                </div>

                <div class="bot-settings-info">
                    <i class="fas fa-info-circle"></i>
                    <div>
                        <strong>Bu xodim uchun alohida bot.</strong>
                        <p>Xodim bu botga ro'yxatdan o'tadi va davomat xabarlarini oladi.</p>
                    </div>
                </div>

                <div class="bot-settings-fields">
                    <div class="bot-field">
                        <label>
                            <i class="fas fa-key"></i>
                            Bot Token <span class="required">*</span>
                        </label>
                        <div class="bot-field-input">
                            <input type="password" 
                                   id="staffBotToken" 
                                   placeholder="123456789:ABCdefGHI..." 
                                   autocomplete="off"
                                   value="${existingData?.botToken || ''}" />
                            <button type="button" class="bot-toggle" onclick="BotSettings.togglePassword('staffBotToken')">
                                <i class="fas fa-eye"></i>
                            </button>
                        </div>
                        <small class="bot-help">
                            <i class="fas fa-info-circle"></i>
                            @BotFather dan yangi bot yarating
                        </small>
                    </div>

                    <div class="bot-field">
                        <label>
                            <i class="fas fa-hashtag"></i>
                            Kanal ID <span class="required">*</span>
                        </label>
                        <input type="text" 
                               id="staffChannelId" 
                               placeholder="-1001234567890" 
                               autocomplete="off"
                               value="${existingData?.channelId || ''}" />
                        <small class="bot-help">
                            <i class="fas fa-info-circle"></i>
                            Kanal ID <code>-100</code> bilan boshlanadi
                        </small>
                    </div>

                    <div class="bot-field">
                        <label>
                            <i class="fas fa-lock"></i>
                            Botga kirish paroli <span class="required">*</span>
                        </label>
                        <div class="bot-field-input">
                            <input type="password" 
                                   id="staffBotPassword" 
                                   placeholder="Kamida 6 ta belgi" 
                                   autocomplete="new-password"
                                   value="" />
                            <button type="button" class="bot-toggle" onclick="BotSettings.togglePassword('staffBotPassword')">
                                <i class="fas fa-eye"></i>
                            </button>
                        </div>
                        <small class="bot-help">
                            <i class="fas fa-info-circle"></i>
                            ${existingData?.botPasswordSet ? 'Yangi parol kiriting (o\'zgartirmasangiz bo\'sh qoldiring)' : 'Xodim botga kirganda shu parolni kiritadi'}
                        </small>
                    </div>
                </div>

                <button type="button" class="bot-save-btn" id="saveStaffBotBtn">
                    <i class="fas fa-save"></i> Botni saqlash
                </button>

                <div class="bot-verify-status" id="staffBotVerifyStatus" style="display:none;"></div>
            </div>
        `;
    },

    // ═══════════════════════════════════════════════════════
    // TEACHER UCHUN
    // ═══════════════════════════════════════════════════════
    renderTeacherBotFields(containerId, existingData = null) {
        const container = document.getElementById(containerId);
        if (!container) {
            console.warn('⚠️ Bot settings container topilmadi:', containerId);
            return;
        }

        container.innerHTML = `
            <div class="bot-settings-section">
                <div class="bot-settings-title">
                    <i class="fas fa-robot"></i>
                    <span>Telegram Bot sozlamalari</span>
                    <span class="bot-settings-badge ${existingData?.verified ? 'verified' : 'not-verified'}">
                        ${existingData?.verified ? '✅ Ulangan' : '⚠️ Sozlanmagan'}
                    </span>
                </div>

                <div class="bot-settings-info">
                    <i class="fas fa-info-circle"></i>
                    <div>
                        <strong>Bu o'qituvchi uchun alohida bot.</strong>
                        <p>O'qituvchi bu botga ro'yxatdan o'tadi va o'z guruhlari uchun xabarlarni oladi.</p>
                    </div>
                </div>

                <div class="bot-settings-fields">
                    <div class="bot-field">
                        <label>
                            <i class="fas fa-key"></i>
                            Bot Token <span class="required">*</span>
                        </label>
                        <div class="bot-field-input">
                            <input type="password" 
                                   id="teacherBotToken" 
                                   placeholder="123456789:ABCdefGHI..." 
                                   autocomplete="off"
                                   value="${existingData?.botToken || ''}" />
                            <button type="button" class="bot-toggle" onclick="BotSettings.togglePassword('teacherBotToken')">
                                <i class="fas fa-eye"></i>
                            </button>
                        </div>
                        <small class="bot-help">
                            <i class="fas fa-info-circle"></i>
                            @BotFather dan yangi bot yarating
                        </small>
                    </div>

                    <div class="bot-field">
                        <label>
                            <i class="fas fa-hashtag"></i>
                            Kanal ID <span class="required">*</span>
                        </label>
                        <input type="text" 
                               id="teacherChannelId" 
                               placeholder="-1001234567890" 
                               autocomplete="off"
                               value="${existingData?.channelId || ''}" />
                        <small class="bot-help">
                            <i class="fas fa-info-circle"></i>
                            Kanal ID <code>-100</code> bilan boshlanadi
                        </small>
                    </div>

                    <div class="bot-field">
                        <label>
                            <i class="fas fa-lock"></i>
                            Botga kirish paroli <span class="required">*</span>
                        </label>
                        <div class="bot-field-input">
                            <input type="password" 
                                   id="teacherBotPassword" 
                                   placeholder="Kamida 6 ta belgi" 
                                   autocomplete="new-password"
                                   value="" />
                            <button type="button" class="bot-toggle" onclick="BotSettings.togglePassword('teacherBotPassword')">
                                <i class="fas fa-eye"></i>
                            </button>
                        </div>
                        <small class="bot-help">
                            <i class="fas fa-info-circle"></i>
                            ${existingData?.botPasswordSet ? 'Yangi parol kiriting (o\'zgartirmasangiz bo\'sh qoldiring)' : 'O\'qituvchi botga kirganda shu parolni kiritadi'}
                        </small>
                    </div>
                </div>

                <button type="button" class="bot-save-btn" id="saveTeacherBotBtn">
                    <i class="fas fa-save"></i> Botni saqlash
                </button>

                <div class="bot-verify-status" id="teacherBotVerifyStatus" style="display:none;"></div>
            </div>
        `;
    },

    // ═══════════════════════════════════════════════════════
    // BOTNI TEKSHIRISH VA SAQLASHGA TAYYORLASH
    // ═══════════════════════════════════════════════════════
    saveStaffBot() { return this.verifyAndPrepare('staff'); },

    saveTeacherBot() { return this.verifyAndPrepare('teacher'); },

    async verifyAndPrepare(who) {
        const input = name => document.getElementById(who + name);
        const button = document.getElementById(who === 'staff' ? 'saveStaffBotBtn' : 'saveTeacherBotBtn');
        if (!button || button.disabled) return;

        const status = (text, type) => this.showStatus(who + 'BotVerifyStatus', text, type);
        const botToken = input('BotToken')?.value?.trim() || '';
        const channelId = input('ChannelId')?.value?.trim() || '';
        const botPassword = input('BotPassword')?.value?.trim() || '';
        const type = input('ChatType')?.value || ''; // select bo'lmasa istalgan turi

        const dataKey = `_${who}BotData`;
        delete window[dataKey];

        const invalid = (text, field) => { status('❌ ' + text, 'error'); input(field)?.focus(); };
        if (!botToken) return invalid('Bot Token majburiy!', 'BotToken');
        if (!/^\d+:[A-Za-z0-9_-]{30,}$/.test(botToken)) return invalid("Bot Token formati noto'g'ri!", 'BotToken');
        if (!channelId) return invalid('Chat ID majburiy!', 'ChannelId');
        if (!/^-\d+$/.test(channelId)) return invalid("Chat ID minus (-) bilan boshlanib, raqamlardan iborat bo'lishi kerak!", 'ChannelId');
        if (botPassword.length < 6) return invalid('Parol kamida 6 ta belgi!', 'BotPassword');

        const original = button.innerHTML;
        button.disabled = true;
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Tekshirilmoqda...';
        const fields = ['BotToken', 'ChannelId', 'BotPassword', 'ChatType'].map(input).filter(Boolean);
        fields.forEach(f => f.disabled = true); // tekshiruv paytida o'zgartirib bo'lmaydi

        try {
            const result = await this.checkTelegram(botToken, channelId, type, text => status(text, 'info'));
            // ⭐ Forma "Saqlash" bosilganda yuboriladi
            window[dataKey] = { botToken, channelId, botPassword };
            status(`✅ Tekshiruv o'tdi: ${result}\nEndi pastdagi "Saqlash" tugmasini bosing.`, 'success');
        } catch (error) {
            status('❌ ' + error.message, 'error');
        } finally {
            fields.forEach(f => f.disabled = false);
            button.disabled = false;
            button.innerHTML = original;
        }
    },

    async checkTelegram(token, chatId, type, progress) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        try {
            progress('Bot Token tekshirilmoqda...');
            const bot = await this.telegramRequest(token, 'getMe', null, controller.signal);

            progress('Chat tekshirilmoqda...');
            const chat = await this.telegramRequest(token, 'getChat', { chat_id: chatId }, controller.signal);
            const isChannel = chat.type === 'channel';
            if (type === 'channel' && !isChannel) throw new Error('Bu ID guruhniki. Chat turini "Guruh" qiling.');
            if (type === 'group' && !['group', 'supergroup'].includes(chat.type)) {
                throw new Error('Bu ID guruhniki emas. Chat turini tekshiring.');
            }

            progress('Bot huquqlari tekshirilmoqda...');
            const member = await this.telegramRequest(token, 'getChatMember', { chat_id: chatId, user_id: bot.id }, controller.signal);
            if (isChannel && !(member.status === 'administrator' && member.can_post_messages)) {
                throw new Error("Botni kanalga admin qiling va xabar yozish huquqini bering.");
            }
            if (['left', 'kicked'].includes(member.status) ||
                (member.status === 'restricted' && !member.can_send_messages)) {
                throw new Error("Bot guruhda yo'q yoki xabar yoza olmaydi.");
            }
            return `@${bot.username} → "${chat.title}"`;
        } finally {
            clearTimeout(timer);
        }
    },

    async telegramRequest(token, method, params, signal) {
        let data;
        try {
            const query = new URLSearchParams(params || {});
            const response = await fetch(`https://api.telegram.org/bot${token}/${method}?${query}`, { signal });
            data = await response.json();
        } catch (e) {
            throw new Error("Telegram bilan bog'lanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.");
        }
        if (data.ok) return data.result;

        const newId = data.parameters && data.parameters.migrate_to_chat_id;
        if (newId) throw new Error(`Guruh superguruhga aylangan. Yangi ID: ${newId}`);
        if (method === 'getMe') throw new Error("Bot Token noto'g'ri. @BotFather dan qayta nusxalang.");
        if (data.error_code === 429) throw new Error("So'rovlar juda ko'p. Birozdan keyin urinib ko'ring.");
        throw new Error(`Chat topilmadi yoki bot unga qo'shilmagan.\nTelegram javobi: ${data.description}`);
    },

    // ═══════════════════════════════════════════════════════
    // PAROLNI KO'RSATISH
    // ═══════════════════════════════════════════════════════
    togglePassword(inputId) {
        const input = document.getElementById(inputId);
        if (!input) return;

        const button = input.parentElement.querySelector('.bot-toggle');
        const icon = button?.querySelector('i');

        if (input.type === 'password') {
            input.type = 'text';
            if (icon) icon.className = 'fas fa-eye-slash';
        } else {
            input.type = 'password';
            if (icon) icon.className = 'fas fa-eye';
        }
    },

    // ═══════════════════════════════════════════════════════
    // STATUS KO'RSATISH
    // ═══════════════════════════════════════════════════════
    showStatus(elementId, message, type) {
        const el = document.getElementById(elementId);
        if (!el) return;

        const color = { success: '#34c759', error: '#ff3b30', info: '#0a84ff' }[type] || '#0a84ff';
        el.textContent = message;
        el.className = `bot-verify-status ${type}`;
        el.style.cssText = `display:block;margin-top:10px;padding:11px 14px;border-radius:8px;font-size:0.8rem;font-weight:600;line-height:1.5;white-space:pre-line;color:${color};border:1px solid ${color};`;
    }
};

// ═══════════════════════════════════════════════════════════
// TUGMALAR: sahifada tayyor turgan va keyin chizilgan tugmalar uchun
// ═══════════════════════════════════════════════════════════
document.addEventListener('click', e => {
    if (e.target.closest('#saveStaffBotBtn')) BotSettings.saveStaffBot();
    if (e.target.closest('#saveTeacherBotBtn')) BotSettings.saveTeacherBot();
});

// Maydon o'zgarsa, qayta tasdiqlash kerak
['input', 'change'].forEach(name => document.addEventListener(name, e => {
    const match = /^(staff|teacher)(BotToken|ChannelId|BotPassword|ChatType)$/.exec(e.target.id);
    if (!match) return;
    delete window[`_${match[1]}BotData`];
    const box = document.getElementById(match[1] + 'BotVerifyStatus');
    if (box) box.style.display = 'none';
}));

// ═══════════════════════════════════════════════════════════
// GLOBAL EXPORT
// ═══════════════════════════════════════════════════════════
window.BotSettings = BotSettings;

console.log('✅ js/bot-settings.js yuklandi (v2.0)');
