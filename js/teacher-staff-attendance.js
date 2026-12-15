// ============================================================
// TEACHER STAFF ATTENDANCE - JAVASCRIPT LOGIC (FULL FIXED v2)
// ⭐ Muzlatilganlarni belgilash to'liq bloklandi
// ⭐ Bot sozlamalari qo'shildi
// ============================================================

const TeacherStaffAttendance = {
    _container: null,
    _date: (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; })(),
    _currentType: 'teachers', // 'teachers' yoki 'staff'
    _teachers: [],
    _staff: [],
    _attendances: [],
    _lockStatus: { locked: false, lock: null },
    _isLoading: false,
    _botSettings: {},
    _editingBot: false,

    // Native alert()/prompt() ayrim muhitda ko'rinmasdan bostiriladi
    // (confirm() bilan bo'lganidek) — shuning uchun toast/modal.
    _toast(msg, type = 'error') {
        if (typeof showToast === 'function') { showToast(msg, type); return; }
        if (typeof showGlassToast === 'function') { showGlassToast(msg); return; }
        console.log(msg);
    },
    _promptReason() {
        return new Promise((resolve) => {
            const old = document.getElementById('tsReasonPrompt');
            if (old) old.remove();
            const m = document.createElement('div');
            m.id = 'tsReasonPrompt';
            m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px;';
            m.innerHTML = `<div style="background:var(--bg-card,#fff);color:var(--text-primary,#111);border-radius:12px;padding:20px;width:100%;max-width:380px;">
                <h4 style="margin:0 0 12px;">Sababni kiriting</h4>
                <input id="tsReasonInput" type="text" placeholder="Sababni yozing..." maxlength="100" autocomplete="off"
                    style="width:100%;box-sizing:border-box;padding:10px 14px;border:1px solid var(--border-color,#ddd);border-radius:8px;background:var(--bg-input,#fff);color:inherit;" />
                <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">
                    <button type="button" id="tsReasonCancel" style="padding:10px 18px;border-radius:8px;border:1px solid var(--border-color,#ddd);background:transparent;color:inherit;cursor:pointer;font-weight:600;">Bekor qilish</button>
                    <button type="button" id="tsReasonOk" style="padding:10px 18px;border-radius:8px;border:none;background:var(--text-primary,#111);color:var(--bg-primary,#fff);cursor:pointer;font-weight:600;">Saqlash</button>
                </div></div>`;
            document.body.appendChild(m);
            const input = document.getElementById('tsReasonInput');
            setTimeout(() => input.focus(), 50);
            const done = (v) => { m.remove(); resolve(v); };
            document.getElementById('tsReasonCancel').addEventListener('click', () => done(null));
            document.getElementById('tsReasonOk').addEventListener('click', () => done(input.value.trim()));
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') { e.preventDefault(); done(input.value.trim()); }
                else if (e.key === 'Escape') done(null);
            });
            m.addEventListener('click', (e) => { if (e.target === m) done(null); });
        });
    },
    // Davomat qatorini shaxsga moslash: type bo'lmasa ham id maydoni yetarli
    _attFor(person) {
        const isT = this._currentType === 'teachers';
        return this._attendances.find(a => {
            const id = isT ? (a.teacherId ?? a.teacherid) : (a.staffId ?? a.staffid);
            if (id == null || String(id) !== String(person._id)) return false;
            if (a.type && a.type !== (isT ? 'teacher' : 'staff')) return false;
            return true;
        });
    },

    // ═══════════════════════════════════════════════════════
    // INIT
    // ═══════════════════════════════════════════════════════
    async init(containerId, options = {}) {
        if (this._isLoading) {
            console.log('⏳ TeacherStaffAttendance allaqachon yuklanmoqda...');
            return;
        }

        console.log('🚀 TeacherStaffAttendance INIT ishga tushdi');
        this._container = document.getElementById(containerId);
        if (!this._container) return;

        this._date = options.date || (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; })();
        this._isLoading = true;
        
        try {
            this.renderSkeleton();
            await this.loadData();
            this.render();
        } catch (error) {
            console.error('❌ TeacherStaffAttendance Init xatosi:', error);
            if (this._container) {
                this._container.innerHTML = `
                    <div class="ts-empty" style="padding: 50px; text-align: center; color: var(--color-danger);">
                        <i class="fas fa-exclamation-triangle" style="font-size:2rem;margin-bottom:10px;opacity:0.5;"></i>
                        <p>Ma'lumotlarni yuklashda xatolik yuz berdi.</p>
                        <button onclick="TeacherStaffAttendance.init('${containerId}', {date: '${this._date}'})" style="margin-top:15px; padding:8px 16px; background:var(--text-primary); color:var(--bg-primary); border:none; border-radius:6px; cursor:pointer;">Qayta urinish</button>
                    </div>
                `;
            }
        } finally {
            this._isLoading = false;
        }
    },

    renderSkeleton() {
        if (!this._container) return;
        this._container.innerHTML = `
            <div class="ts-loading" style="padding: 50px 20px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 15px;">
                <div class="loading-spinner" style="width: 35px; height: 35px; border: 3px solid var(--border-color); border-top-color: var(--text-primary); border-radius: 50%; animation: tsSpin 0.8s linear infinite;"></div>
                <p style="color: var(--text-muted); font-weight: 500;">Yuklanmoqda...</p>
            </div>
        `;
    },

    async loadData() {
        const isTeachers = this._currentType === 'teachers';
        const lockType = isTeachers ? 'teachers' : 'staff';
        const botEndpoint = isTeachers ? '/api/settings/teacher-bot' : null; // xodimlar: alohida bot yo'q, asosiy bot
        
        const [teachersRes, staffRes, attRes, lockRes, botRes] = await Promise.all([
            API.getTeachers(),
            API.getStaff(),
            API.getAttendances({ date: this._date }),
            API.getLockStatus(this._date, lockType),
            botEndpoint ? API.get(botEndpoint) : Promise.resolve(null)
        ]);

        this._teachers = (teachersRes && teachersRes.success) ? teachersRes.data : [];
        this._staff = (staffRes && staffRes.success) ? staffRes.data : [];
        this._attendances = (attRes && attRes.success) ? attRes.data : [];
        
        if (lockRes && lockRes.success) {
            this._lockStatus = { locked: lockRes.locked, lock: lockRes.lock };
        } else {
            this._lockStatus = { locked: false, lock: null };
        }

        if (botRes && botRes.success) {
            this._botSettings = botRes.settings || {};
        } else {
            this._botSettings = {};
        }
    },

    render() {
        if (!this._container) return;

        const lockBanner = this._lockStatus.locked ? this.renderLockBanner() : '';
        const footer = !this._lockStatus.locked ? this.renderFooter() : '';

        this._container.innerHTML = `
            <div class="ts-container">
                ${lockBanner}
                
                <!-- Tabs -->
                <div class="ts-tabs" style="display: flex; gap: 8px; margin-bottom: 20px; background: var(--bg-hover); padding: 6px; border-radius: 12px; border: 1px solid var(--border-color);">
                    <button class="ts-tab ${this._currentType === 'teachers' ? 'active' : ''}" 
                            onclick="TeacherStaffAttendance.switchType('teachers')"
                            style="flex: 1; padding: 10px; border-radius: 8px; border: ${this._currentType === 'teachers' ? '1px solid var(--border-color)' : '1px solid transparent'}; background: ${this._currentType === 'teachers' ? 'var(--bg-card)' : 'transparent'}; color: ${this._currentType === 'teachers' ? 'var(--text-primary)' : 'var(--text-muted)'}; font-weight: 600; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 8px;">
                        <i class="fas fa-chalkboard-teacher"></i> O'qituvchilar
                        <span style="background: ${this._currentType === 'teachers' ? 'var(--text-primary)' : 'var(--bg-card)'}; color: ${this._currentType === 'teachers' ? 'var(--bg-primary)' : 'var(--text-muted)'}; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem;">${this._teachers.length}</span>
                    </button>
                    <button class="ts-tab ${this._currentType === 'staff' ? 'active' : ''}" 
                            onclick="TeacherStaffAttendance.switchType('staff')"
                            style="flex: 1; padding: 10px; border-radius: 8px; border: ${this._currentType === 'staff' ? '1px solid var(--border-color)' : '1px solid transparent'}; background: ${this._currentType === 'staff' ? 'var(--bg-card)' : 'transparent'}; color: ${this._currentType === 'staff' ? 'var(--text-primary)' : 'var(--text-muted)'}; font-weight: 600; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 8px;">
                        <i class="fas fa-users"></i> Xodimlar
                        <span style="background: ${this._currentType === 'staff' ? 'var(--text-primary)' : 'var(--bg-card)'}; color: ${this._currentType === 'staff' ? 'var(--bg-primary)' : 'var(--text-muted)'}; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem;">${this._staff.length}</span>
                    </button>
                </div>

                ${this._currentType === 'teachers' ? `<!-- BOT SOZLAMALARI (faqat o'qituvchilar) -->
                <div id="ts-bot-settings">${this.renderBotSettings()}</div>` : ''}

                <!-- Table Area -->
                <div id="ts-table-container">
                    ${this.renderTable()}
                </div>

                ${footer}
            </div>
        `;
    },

    renderBotSettings() {
        const isTeacher = this._currentType === 'teachers';
        const settings = this._botSettings || {};
        const channelId = String(settings.channelId || '').replace(/"/g, '&quot;');
        const verified = settings.verified === true;

        const hasToken = settings.botTokenSet === true;
        const hasPassword = settings.botPasswordSet === true;
        const locked = hasToken && !this._editingBot;
        const DOTS = '••••••••••••';

        const inputStyle = 'width: 100%; padding: 10px 14px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-input); color: var(--text-primary); font-size: 0.85rem; box-sizing: border-box;';
        const lockedStyle = inputStyle + ' opacity: 0.7; cursor: not-allowed; letter-spacing: 2px;';
        const labelStyle = 'display: block; font-size: 0.75rem; font-weight: 600; color: var(--text-muted); margin-bottom: 6px;';
        const btnMain = 'padding: 10px 20px; background: var(--text-primary); color: var(--bg-primary); border: none; border-radius: 8px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; font-size: 0.85rem;';
        const btnGhost = 'padding: 10px 20px; background: transparent; color: var(--text-primary); border: 1px solid var(--border-color); border-radius: 8px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; font-size: 0.85rem;';

        let tokenField, passwordField, channelAttr, buttons;

        if (locked) {
            tokenField = `<input type="text" id="botTokenInput" value="${DOTS}" readonly disabled style="${lockedStyle}" />`;
            passwordField = hasPassword
                ? `<input type="text" id="botPasswordInput" value="${DOTS}" readonly disabled style="${lockedStyle}" />`
                : `<input type="text" id="botPasswordInput" value="" placeholder="Parol o'rnatilmagan" readonly disabled style="${lockedStyle}" />`;
            channelAttr = 'readonly disabled style="' + lockedStyle.replace('letter-spacing: 2px;', '') + '"';
            buttons = `
                <button onclick="TeacherStaffAttendance.startEditBot()" style="${btnMain}">
                    <i class="fas fa-edit"></i> Tahrirlash
                </button>`;
        } else {
            tokenField = `<input type="password" id="botTokenInput" autocomplete="new-password"
                placeholder="${hasToken ? "Yangi token (bo'sh qoldirsangiz o'zgarmaydi)" : '123456789:ABCdefGHI...'}" style="${inputStyle}" />`;
            passwordField = `<input type="password" id="botPasswordInput" autocomplete="new-password"
                placeholder="${hasPassword ? "Yangi parol (bo'sh qoldirsangiz o'zgarmaydi)" : 'Kiritish shart emas'}" style="${inputStyle}" />`;
            channelAttr = `style="${inputStyle}"`;
            buttons = `
                <button onclick="TeacherStaffAttendance.saveBotSettings(event)" style="${btnMain}">
                    <i class="fas fa-save"></i> Sozlamalarni saqlash
                </button>
                ${hasToken ? `<button onclick="TeacherStaffAttendance.cancelEditBot()" style="${btnGhost}">
                    <i class="fas fa-times"></i> Bekor qilish
                </button>` : ''}`;
        }

        return `
            <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 20px; margin-bottom: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                    <h3 style="font-size: 1rem; color: var(--text-primary); margin: 0; display: flex; align-items: center; gap: 8px;">
                        <i class="fab fa-telegram" style="color: #0088cc; font-size: 1.2rem;"></i>
                        O'qituvchilar boti sozlamalari
                    </h3>
                    <span style="background: ${verified ? 'rgba(52, 199, 89, 0.1)' : 'var(--bg-hover)'}; color: ${verified ? '#34c759' : 'var(--text-muted)'}; padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 600; border: 1px solid ${verified ? 'rgba(52, 199, 89, 0.3)' : 'var(--border-color)'};">
                        ${verified ? 'Ulangan' : 'Sozlanmagan'}
                    </span>
                </div>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">
                    <div>
                        <label style="${labelStyle}">Bot Token</label>
                        ${tokenField}
                    </div>
                    <div>
                        <label style="${labelStyle}">Kanal ID (ixtiyoriy)</label>
                        <input type="text" id="botChannelIdInput" value="${channelId}" placeholder="-1001234567890" ${channelAttr} />
                    </div>
                    <div>
                        <label style="${labelStyle}">Ro'yxatdan o'tish paroli</label>
                        ${passwordField}
                    </div>
                </div>
                <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-top: 15px;">
                    ${buttons}
                </div>
            </div>
        `;
    },

    startEditBot() {
        this._editingBot = true;
        this.refreshBotSettings();
        const el = document.getElementById('botTokenInput');
        if (el) el.focus();
    },

    cancelEditBot() {
        this._editingBot = false;
        this.refreshBotSettings();
    },

    refreshBotSettings() {
        const box = document.getElementById('ts-bot-settings');
        if (box) box.innerHTML = this.renderBotSettings();
        else this.render();
    },

    async saveBotSettings(e) {
        const botTokenInput = document.getElementById('botTokenInput');
        const channelIdInput = document.getElementById('botChannelIdInput');
        const botPasswordInput = document.getElementById('botPasswordInput');
        if (!botTokenInput || !channelIdInput || !botPasswordInput) return;

        const hasToken = this._botSettings && this._botSettings.botTokenSet === true;
        const botToken = botTokenInput.value.trim();
        const rawChannelId = channelIdInput.value.trim();
        const normalizeChannelId = (v) => { let s = String(v||'').trim().replace(/^https?:\/\/(t\.me|telegram\.me)\//i,'').replace(/\/$/,''); if (/^-?\d+$/.test(s)) return s; s = s.replace(/^@/,''); return /^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(s) ? '@'+s : null; };
        const channelId = rawChannelId ? normalizeChannelId(rawChannelId) : '';
        const botPassword = botPasswordInput.value.trim();

        if (!botToken && !hasToken) {
            this._toast('Bot Token kiritilishi shart!');
            botTokenInput.focus();
            return;
        }
        if (rawChannelId && !channelId) {
            this._toast('Kanal ID noto\'g\'ri format! Misol: -1001234567890 yoki @kanal_nomi');
            channelIdInput.focus();
            return;
        }
        if (botPassword && botPassword.length < 4) {
            this._toast('Parol kamida 4 ta belgidan iborat bo\'lishi kerak!');
            botPasswordInput.focus();
            return;
        }

        const btn = e?.target?.closest('button') || e?.currentTarget;
        let originalHtml = '';
        if (btn) {
            originalHtml = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Tekshirilmoqda...';
        }

        const endpoint = '/api/settings/teacher-bot';
        const payload = { channelId };
        if (botToken) payload.botToken = botToken;
        if (botPassword) payload.botPassword = botPassword;

        try {
            const res = await API.put(endpoint, payload);

            if (res.success) {
                this._toast('✅ Bot sozlamalari saqlandi! Token va parol shifrlangan holda saqlanadi.', 'success');
                this._editingBot = false;
                await this.loadData();
                this.render();
            } else if (res.action === 'make_admin' || res.action === 'add_bot') {
                const guide = `
⚠️ DIQQAT! BOTINGIZ KANALDA ADMIN EMAS!

Siz kiritgan bot @${res.botUsername || 'bot'} kanalingizda xabar yuborish huquqiga ega emas.

📌 ANIQ YECHIM (Telegramda bajaring):
1. Telegram'da o'zingizning kanalingizni (yoki guruhini) oching.
2. Kanal nomiga bosing -> "Manage" (Boshqarish) -> "Administrators" (Administratorlar).
3. "Add Administrator" (Administrator qo'shish) tugmasini bosing.
4. Ro'yxatdan @${res.botUsername || 'bot'} ni qidirib toping va tanlang.
5. Ruxsatlar (Permissions) bo'limida quyidagilarni YOQING (✅):
   - Post Messages (Xabar yuborish)
   - Delete Messages (Xabarlarni o'chirish)
6. "Save" (Saqlash) tugmasini bosing.
7. Qaytib kelib, "Sozlamalarni saqlash" tugmasini yana bir bor bosing.
                `;
                this._toast(guide);
            } else {
                this._toast('❌ ' + (res.message || 'Xatolik yuz berdi!') + ((res.error && !(res.message||'').includes(res.error)) ? ` (${res.error})` : ''));
            }
        } catch (error) {
            console.error(error);
            this._toast('Tarmoq xatosi!');
        } finally {
            const stillThere = btn && document.body.contains(btn);
            if (stillThere) { btn.disabled = false; btn.innerHTML = originalHtml; }
        }
    },
    
    renderLockBanner() {
        return `
            <div style="display: flex; align-items: center; gap: 15px; padding: 16px 20px; margin-bottom: 20px; background: rgba(52, 199, 89, 0.1); border: 1px solid rgba(52, 199, 89, 0.3); border-radius: 12px; flex-wrap: wrap;">
                <div style="width: 40px; height: 40px; border-radius: 50%; background: rgba(52, 199, 89, 0.2); color: #34c759; display: flex; align-items: center; justify-content: center; font-size: 1.2rem;">
                    <i class="fas fa-lock"></i>
                </div>
                <div style="flex: 1; min-width: 200px;">
                    <h4 style="margin: 0 0 4px 0; color: var(--text-primary); font-size: 0.95rem;">Davomat yuborilgan va muzlatilgan!</h4>
                    <p style="margin: 0; color: var(--text-muted); font-size: 0.8rem;">Tahrirlash uchun avval xabarlarni o'chirib, ochishingiz kerak.</p>
                </div>
                <button onclick="TeacherStaffAttendance.unlock()" style="padding: 10px 20px; background: var(--text-primary); color: var(--bg-primary); border: none; border-radius: 8px; font-weight: 600; font-size: 0.85rem; cursor: pointer; display: flex; align-items: center; gap: 8px;">
                    <i class="fas fa-edit"></i> Tahrirlash
                </button>
            </div>
        `;
    },

    renderTable() {
        const people = this._currentType === 'teachers' ? this._teachers : this._staff;
        
        if (people.length === 0) {
            return `
                <div style="padding: 60px 20px; text-align: center; background: var(--bg-card); border-radius: 12px; border: 1px solid var(--border-color);">
                    <i class="fas fa-users-slash" style="font-size: 3rem; color: var(--text-muted); opacity: 0.3; margin-bottom: 15px;"></i>
                    <p style="color: var(--text-muted); margin: 0;">Ma'lumot topilmadi</p>
                </div>
            `;
        }

        const stats = this.calculateStats(people);

        const svgPresent = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><polyline points="20 6 9 17 4 12"/></svg>`;
        const svgReason = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
        const svgAbsent = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;

        const rows = people.map((person, index) => {
            const att = this._attFor(person);
            
            const status = att ? (att.attendance || att.status) : null;
            const nameStyle = "max-width: 250px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block;";
            const initial = (person.fullName || 'U').charAt(0).toUpperCase();

            // ⭐ ASOSIY TUZATISH: Muzlatilganlarni aniqlash
            const isFrozen = person.status === 'frozen' || person.status === 'inactive';
            const disabledAttr = (this._lockStatus.locked || isFrozen) ? 'disabled' : '';
            const disabledStyle = (this._lockStatus.locked || isFrozen) ? 'opacity: 0.5; cursor: not-allowed;' : 'cursor: pointer;';

            return `
                <tr style="border-bottom: 1px solid var(--border-color); ${isFrozen ? 'background: rgba(255,59,48,0.02);' : ''}">
                    <td style="padding: 15px; color: var(--text-muted); font-weight: 600; font-size: 0.85rem;">${index + 1}</td>
                    <td style="padding: 15px;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <div style="width: 40px; height: 40px; border-radius: 50%; background: var(--bg-hover); color: var(--text-primary); display: flex; align-items: center; justify-content: center; font-weight: 700; flex-shrink: 0; overflow: hidden; border: 1px solid var(--border-color);">
                                ${person.avatar ? `<img src="${person.avatar}" style="width:100%;height:100%;object-fit:cover;" />` : initial}
                            </div>
                            <div style="min-width: 0;">
                                <div style="${nameStyle} font-weight: 600; color: var(--text-primary); font-size: 0.9rem;" title="${person.fullName}">
                                    ${person.fullName}
                                    ${isFrozen ? '<i class="fas fa-lock" style="color: #ff3b30; margin-left: 6px; font-size: 0.75rem;"></i>' : ''}
                                </div>
                                <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 4px;">
                                    ${person.phone || (this._currentType === 'teachers' ? person.subject : person.position) || ''}
                                </div>
                            </div>
                        </div>
                    </td>
                    <td style="padding: 15px; text-align: center;">
                        <button onclick="TeacherStaffAttendance.setStatus('${person._id}', 'present')" ${disabledAttr}
                                style="width: 38px; height: 38px; border-radius: 50%; border: 1px solid ${status === 'present' ? '#34c759' : 'var(--border-color)'}; background: ${status === 'present' ? '#34c759' : 'transparent'}; color: ${status === 'present' ? '#fff' : 'var(--text-muted)'}; ${disabledStyle} display: inline-flex; align-items: center; justify-content: center; transition: all 0.2s;">
                            ${svgPresent}
                        </button>
                    </td>
                    <td style="padding: 15px; text-align: center;">
                        <button onclick="TeacherStaffAttendance.setStatus('${person._id}', 'absent_reason')" ${disabledAttr}
                                style="width: 38px; height: 38px; border-radius: 50%; border: 1px solid ${status === 'absent_reason' ? '#ff9500' : 'var(--border-color)'}; background: ${status === 'absent_reason' ? '#ff9500' : 'transparent'}; color: ${status === 'absent_reason' ? '#fff' : 'var(--text-muted)'}; ${disabledStyle} display: inline-flex; align-items: center; justify-content: center; transition: all 0.2s;">
                            ${svgReason}
                        </button>
                    </td>
                    <td style="padding: 15px; text-align: center;">
                        <button onclick="TeacherStaffAttendance.setStatus('${person._id}', 'absent')" ${disabledAttr}
                                style="width: 38px; height: 38px; border-radius: 50%; border: 1px solid ${status === 'absent' ? '#ff3b30' : 'var(--border-color)'}; background: ${status === 'absent' ? '#ff3b30' : 'transparent'}; color: ${status === 'absent' ? '#fff' : 'var(--text-muted)'}; ${disabledStyle} display: inline-flex; align-items: center; justify-content: center; transition: all 0.2s;">
                            ${svgAbsent}
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        return `
            <!-- Stats -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(100px, 1fr)); gap: 10px; margin-bottom: 20px;">
                <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 15px; text-align: center;">
                    <div style="font-size: 1.4rem; font-weight: 800; color: var(--text-primary);">${stats.total}</div>
                    <div style="font-size: 0.7rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px;">Jami</div>
                </div>
                <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 15px; text-align: center;">
                    <div style="font-size: 1.4rem; font-weight: 800; color: #34c759;">${stats.present}</div>
                    <div style="font-size: 0.7rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px;">Keldi</div>
                </div>
                <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 15px; text-align: center;">
                    <div style="font-size: 1.4rem; font-weight: 800; color: #ff9500;">${stats.reason}</div>
                    <div style="font-size: 0.7rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px;">Sababli</div>
                </div>
                <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 15px; text-align: center;">
                    <div style="font-size: 1.4rem; font-weight: 800; color: #ff3b30;">${stats.absent}</div>
                    <div style="font-size: 0.7rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px;">Kelmadi</div>
                </div>
                <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 15px; text-align: center;">
                    <div style="font-size: 1.4rem; font-weight: 800; color: var(--text-muted);">${stats.notMarked}</div>
                    <div style="font-size: 0.7rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px;">Belgilanmagan</div>
                </div>
            </div>

            <!-- Table -->
            <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; overflow: hidden; margin-bottom: 20px;">
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse; min-width: 500px;">
                        <thead style="background: var(--bg-hover); border-bottom: 1px solid var(--border-color);">
                            <tr>
                                <th style="padding: 15px; text-align: left; font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700;">#</th>
                                <th style="padding: 15px; text-align: left; font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700;">Xodim / O'qituvchi</th>
                                <th style="padding: 15px; text-align: center; font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700; width: 80px;">Keldi</th>
                                <th style="padding: 15px; text-align: center; font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700; width: 80px;">Sababli</th>
                                <th style="padding: 15px; text-align: center; font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700; width: 80px;">Kelmadi</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rows}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    renderFooter() {
        return `
            <div style="display: flex; justify-content: flex-end;">
                <button onclick="TeacherStaffAttendance.sendToTelegram(event)" 
                        style="padding: 12px 24px; background: var(--text-primary); color: var(--bg-primary); border: none; border-radius: 8px; font-size: 0.9rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; transition: filter 0.2s;">
                    <i class="fab fa-telegram-plane"></i> Telegramga yuborish
                </button>
            </div>
        `;
    },

    calculateStats(people) {
        let present = 0, reason = 0, absent = 0, notMarked = 0;

        people.forEach(p => {
            const att = this._attFor(p);
            const st = att ? (att.attendance || att.status) : null;
            if (!att || !st) notMarked++;
            else if (st === 'present') present++;
            else if (st === 'absent_reason') reason++;
            else if (st === 'absent') absent++;
        });

        return { total: people.length, present, reason, absent, notMarked };
    },

    switchType(type) {
        if (this._currentType === type) return;
        this._currentType = type;
        this._editingBot = false;
        this.init(this._container.id, { date: this._date });
    },

    // ⭐ ASOSIY TUZATISH: JS ichida ham tekshiruv
    async setStatus(id, status) {
        if (this._lockStatus.locked) {
            this._toast('Davomat yuborilgan va muzlatilgan. Avval tahrirlash uchun oching.');
            return;
        }

        const people = this._currentType === 'teachers' ? this._teachers : this._staff;
        const person = people.find(p => String(p._id) === String(id));

        if (!person) return;

        // Muzlatilgan bo'lsa to'xtatamiz
        if (person.status === 'frozen' || person.status === 'inactive') {
            this._toast('Muzlatilgan yoki faol emas xodim/o\'qituvchi uchun davomat belgilash mumkin emas!');
            return;
        }

        let reason = '';
        if (status === 'absent_reason') {
            reason = await this._promptReason();
            if (reason === null) return; 
            if (!reason.trim()) {
                this._toast('Sabab yozilishi shart!');
                return;
            }
        }

        const entityType = this._currentType === 'teachers' ? 'teacher' : 'staff';
        const existingIndex = this._attendances.findIndex(a => {
            const aid = entityType === 'teacher' ? (a.teacherId ?? a.teacherid) : (a.staffId ?? a.staffid);
            return aid != null && String(aid) === String(id) && (!a.type || a.type === entityType);
        });

        if (existingIndex >= 0) {
            this._attendances[existingIndex].attendance = status;
            this._attendances[existingIndex].status = status;
            this._attendances[existingIndex].reason = reason.trim();
        } else {
            const newAtt = { attendance: status, status: status, type: entityType, reason: reason.trim(), date: this._date };
            if (entityType === 'teacher') newAtt.teacherId = id;
            else newAtt.staffId = id;
            this._attendances.push(newAtt);
        }
        
        document.getElementById('ts-table-container').innerHTML = this.renderTable();

        const payload = {
            date: this._date,
            attendance: status,
            reason: reason.trim(),
            type: entityType
        };

        if (entityType === 'teacher') payload.teacherId = id;
        else payload.staffId = id;

        try {
            const res = await API.createAttendance(payload);
            if (!res.success) {
                this._toast('Xatolik yuz berdi: ' + (res.message || '') + (res.error ? ' (' + res.error + ')' : ''));
                await this.loadData();
                this.render();
            }
        } catch (error) {
            console.error('Tarmoq xatosi:', error);
            this._toast('Tarmoq xatosi!');
            await this.loadData();
            this.render();
        }
    },

    async sendToTelegram(e) {
        const stats = this.calculateStats(this._currentType === 'teachers' ? this._teachers : this._staff);
        
        if (stats.notMarked > 0) {
            if (!(await appConfirm(`${stats.notMarked} ta kishi belgilanmagan. Baribir yuborishni xohlaysizmi?`))) return;
        } else if (stats.total === 0) {
            this._toast('Yuborish uchun ma\'lumot yo\'q!');
            return;
        }

        const type = this._currentType === 'teachers' ? 'teachers' : 'staff';
        const btn = e?.target?.closest('button') || e?.currentTarget;
        let originalHtml = '';
        
        if (btn) {
            originalHtml = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Yuborilmoqda...';
        }

        try {
            const res = await API.post('/api/attendance/teacher-staff/send', {
                date: this._date,
                type: type
            });

            if (res.success) {
                const ch = res.channel?.success ? 'Kanal: ✅' : 'Kanal: —';
                const per = res.personal ? `Shaxsiy: ${res.personal.sent || 0} yuborildi${res.personal.failed ? `, ${res.personal.failed} xato` : ''}` : '';
                this._toast(`${res.message || '✅ Telegramga muvaffaqiyatli yuborildi!'}\n${ch} · ${per}`, 'success');
                await this.loadData();
                this.render();
            } else {
                this._toast('❌ ' + (res.message || 'Yuborishda xatolik!') + ((res.error && !(res.message||'').includes(res.error)) ? ` (${res.error})` : '') + ((res.channel?.error && !(res.message||'').includes(res.channel.error)) ? `\nKanal: ${res.channel.error}` : ''));
            }
        } catch (error) {
            console.error('Telegramga yuborish xatosi:', error);
            this._toast('❌ Tarmoq xatosi: ' + (error.message || error));
        } finally {
            if (btn) { btn.disabled = false; btn.innerHTML = originalHtml; }
        }
    },

    async unlock() {
        if (!(await appConfirm('Diqqat! Telegramdagi eski xabarlar o\'chiriladi va davomat qayta tahrirlash uchun ochiladi. Davom etasizmi?'))) return;

        const type = this._currentType === 'teachers' ? 'teachers' : 'staff';

        try {
            const res = await API.post('/api/attendance/teacher-staff/unlock', {
                date: this._date,
                type: type
            });

            if (res.success) {
                this._toast('✅ Tahrirlash uchun ochildi! Endi o\'zgartirishingiz mumkin.', 'success');
                await this.loadData(); 
                this.render();
            } else {
                this._toast('❌ ' + (res.message || 'Xatolik!') + (res.error ? ` (${res.error})` : ''));
            }
        } catch (error) {
            console.error('Unlock xatosi:', error);
            this._toast('❌ Tarmoq xatosi: ' + (error.message || error));
        }
    }
};

window.TeacherStaffAttendance = TeacherStaffAttendance;
console.log('✅ teacher-staff-attendance.js yuklandi (To\'liq barqaror versiya v2)');
