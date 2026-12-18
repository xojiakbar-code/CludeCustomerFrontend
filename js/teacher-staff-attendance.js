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
    _gateUnlocked: new Set(), // qulfi ochilganlar: type:id:date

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

    // Jadval tekshiruvi: shu kunda dars/ish kuni bormi?
    _hasSchedule(person) {
        const entries = this._currentType === 'teachers'
            ? (person.lessons || person.schedule || [])
            : (person.workDays || person.workdays || []);
        const DAY = { yakshanba:0, sunday:0, sun:0, dushanba:1, monday:1, mon:1, seshanba:2, tuesday:2, tue:2, chorshanba:3, wednesday:3, wed:3, payshanba:4, thursday:4, thu:4, juma:5, friday:5, fri:5, shanba:6, saturday:6, sat:6 };
        const m = String(this._date).match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (!m) return true;
        const wd = new Date(+m[1], +m[2] - 1, +m[3]).getDay();
        let arr = entries;
        if (typeof arr === 'string') { try { arr = JSON.parse(arr); } catch (e) { arr = []; } }
        if (!Array.isArray(arr)) return false;
        return arr.some(e => {
            const raw = (e && typeof e === 'object') ? (e.day ?? e.kun ?? e.weekday ?? e.dayName ?? e.dayIndex) : e;
            if (raw === undefined || raw === null) return false;
            const key = String(raw).trim().toLowerCase().replace(/['’`]/g, '');
            const idx = DAY[key] ?? (/^[0-7]$/.test(key) ? (key === '7' ? 0 : +key) : null);
            return idx === wd;
        });
    },
    _gateKey(person) { return `${this._currentType}:${person._id}:${this._date}`; },
    _isGateLocked(person) {
        return !this._hasSchedule(person) && !this._gateUnlocked.has(this._gateKey(person));
    },
    async unlockGate(id) {
        const isT = this._currentType === 'teachers';
        const msg = isT
            ? 'Bugun bu o\'qituvchida dars kuni emas. Qulfni ochib davomat belgilaysizmi?'
            : 'Bugun bu xodimda ish kuni emas. Qulfni ochib davomat belgilaysizmi?';
        if (typeof appConfirm === 'function' && !(await appConfirm(msg))) return;
        this._gateUnlocked.add(`${this._currentType}:${id}:${this._date}`);
        document.getElementById('ts-table-container').innerHTML = this.renderTable();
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

        // Xodimlar boti kartasi slotda turgan bo'lsa, container
        // innerHTML bilan o'chib ketmasligi uchun oldin chiqariladi
        if (typeof window.detachStaffBotCard === 'function') window.detachStaffBotCard();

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
        // Spinner o'rniga render() bilan bir xil tuzilma: ichki tablar (41),
        // 5 statistika kartasi (76), jadval (sarlavha 45, qator 70,
        // min-width:500 scroll) va Telegram tugmasi (42). Tab almashganda
        // yoki sana o'zgarganda sahifa balandligi sakramaydi.
        if (!document.getElementById('tsSkeletonStyles')) {
            const style = document.createElement('style');
            style.id = 'tsSkeletonStyles';
            style.textContent = `
                .ts-skeleton-box {
                    background: var(--bg-hover, #2c2c2e);
                    border-radius: 8px;
                    position: relative;
                    overflow: hidden;
                }
                .ts-skeleton-box::after {
                    content: "";
                    position: absolute;
                    inset: 0;
                    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent);
                    transform: translateX(-100%);
                    animation: tsSkeletonShimmer 1.5s infinite;
                }
                [data-theme="light"] .ts-skeleton-box::after {
                    background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent);
                }
                @keyframes tsSkeletonShimmer { 100% { transform: translateX(100%); } }
                @media (prefers-reduced-motion: reduce) {
                    .ts-skeleton-box::after { animation: none; }
                }
            `;
            document.head.appendChild(style);
        }
        const line = (w, h) => `<div class="ts-skeleton-box" style="width:${w};height:${h}px;border-radius:6px;"></div>`;
        let stats = '';
        for (let i = 0; i < 5; i++) {
            stats += `<div style="height:76px;box-sizing:border-box;background:var(--bg-card);border:1px solid var(--border-color);border-radius:12px;padding:15px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;">${line('40%', 24)}${line('60%', 10)}</div>`;
        }
        let rows = '';
        for (let i = 0; i < 6; i++) {
            rows += `
                <div style="display:flex;gap:16px;align-items:center;height:70px;padding:0 15px;box-sizing:border-box;border-bottom:1px solid var(--border-color);">
                    ${line('14px', 12)}
                    <div class="ts-skeleton-box" style="width:40px;height:40px;border-radius:50%;flex-shrink:0;"></div>
                    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;">${line('50%', 12)}${line('30%', 10)}</div>
                    <div class="ts-skeleton-box" style="width:38px;height:38px;border-radius:50%;flex-shrink:0;"></div>
                    <div class="ts-skeleton-box" style="width:38px;height:38px;border-radius:50%;flex-shrink:0;"></div>
                    <div class="ts-skeleton-box" style="width:38px;height:38px;border-radius:50%;flex-shrink:0;"></div>
                </div>`;
        }
        // Har ichki tabda o'z bot kartasi skeletoni chiqadi
        // (real karta joyida: ichki tablar ostida, statistika ustida)
        const staffBotSkeleton = `
                <div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:12px;padding:18px 22px;margin-bottom:16px;box-sizing:border-box;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
                        <div class="ts-skeleton-box" style="width:210px;max-width:60%;height:18px;border-radius:6px;"></div>
                        <div class="ts-skeleton-box" style="width:110px;height:24px;border-radius:999px;flex-shrink:0;"></div>
                    </div>
                    <div class="ts-skeleton-box" style="width:85%;height:11px;border-radius:6px;margin-top:12px;"></div>
                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:12px 16px;margin-top:14px;">
                        ${'<div><div class="ts-skeleton-box" style="width:90px;height:11px;border-radius:6px;margin-bottom:6px;"></div><div class="ts-skeleton-box" style="height:42px;"></div></div>'.repeat(4)}
                    </div>
                    <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap;">
                        <div class="ts-skeleton-box" style="width:140px;max-width:45%;height:42px;"></div>
                        <div class="ts-skeleton-box" style="width:160px;max-width:45%;height:42px;"></div>
                    </div>
                </div>`;
        this._container.innerHTML = `
            <div class="ts-container" aria-hidden="true">
                <div style="display:flex;gap:8px;margin-bottom:20px;background:var(--bg-hover);padding:6px;border-radius:12px;border:1px solid var(--border-color);box-sizing:border-box;">
                    <div class="ts-skeleton-box" style="flex:1;height:41px;background:var(--bg-card);"></div>
                    <div class="ts-skeleton-box" style="flex:1;height:41px;background:var(--bg-card);"></div>
                </div>
                ${staffBotSkeleton}
                <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:20px;">
                    ${stats}
                </div>
                <div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:12px;overflow:hidden;margin-bottom:20px;">
                    <div style="overflow-x:auto;">
                        <div style="min-width:500px;">
                            <div style="display:flex;gap:16px;align-items:center;height:45px;padding:0 15px;box-sizing:border-box;background:var(--bg-hover);border-bottom:1px solid var(--border-color);">
                                ${line('14px', 11)}
                                <div class="ts-skeleton-box" style="flex:1;max-width:180px;height:11px;border-radius:6px;"></div>
                                <div class="ts-skeleton-box" style="width:44px;height:11px;border-radius:6px;margin-left:auto;"></div>
                                ${line('52px', 11)}
                                ${line('52px', 11)}
                            </div>
                            ${rows}
                        </div>
                    </div>
                </div>
                <div style="display:flex;justify-content:flex-end;">
                    <div class="ts-skeleton-box" style="width:212px;max-width:100%;height:42px;"></div>
                </div>
            </div>
        `;
    },

    async loadData() {
        const isTeachers = this._currentType === 'teachers';
        const lockType = isTeachers ? 'teachers' : 'staff';
        
        const [teachersRes, staffRes, attRes, lockRes] = await Promise.all([
            API.getTeachers(),
            API.getStaff(),
            API.getAttendances({ date: this._date }),
            API.getLockStatus(this._date, lockType)
        ]);

        this._teachers = (teachersRes && teachersRes.success) ? teachersRes.data : [];
        this._staff = (staffRes && staffRes.success) ? staffRes.data : [];
        this._attendances = (attRes && attRes.success) ? attRes.data : [];
        
        if (lockRes && lockRes.success) {
            this._lockStatus = { locked: lockRes.locked, lock: lockRes.lock };
        } else {
            this._lockStatus = { locked: false, lock: null };
        }

    },

    render() {
        if (!this._container) return;

        // Bot kartasi slotda bo'lsa, innerHTML uni o'chirmasligi uchun chiqariladi
        if (typeof window.detachStaffBotCard === 'function') window.detachStaffBotCard();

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

                ${this._currentType === 'staff'
                    ? '<!-- Xodimlar davomat boti kartasi shu yerga ko\'chiriladi (faqat Xodimlar tabida) --><div id="staffBotSlot"></div>'
                    : '<!-- O\'qituvchilar davomat boti kartasi shu yerga ko\'chiriladi (faqat O\'qituvchilar tabida) --><div id="teacherBotSlot"></div>'}

                <!-- Table Area -->
                <div id="ts-table-container">
                    ${this.renderTable()}
                </div>

                ${footer}
            </div>
        `;

        // Bot kartasi: har biri faqat o'z ichki tabida, statistika ustida
        if (typeof window.syncStaffBotCardVisibility === 'function') window.syncStaffBotCardVisibility();
    },

    renderLockBanner() {
        const info = (typeof attLockInfo === 'function') ? attLockInfo(this._lockStatus.lock) : null;
        const expired = !!(info && info.expired);
        const canEdit = !info || info.canEdit;
        const left = info && !expired
            ? ` <b>${typeof attLockDeadlineText === 'function' ? attLockDeadlineText(this._lockStatus.lock) : 'Keyingi darsgacha tahrirlash mumkin.'}</b>`
            : '';
        return `
            <div class="att-lock-banner ${expired ? 'expired' : ''}">
                <div class="att-lock-icon"><i class="fas fa-lock"></i></div>
                <div class="att-lock-text">
                    <h4>${expired ? 'Davomat to\'liq muzlagan!' : 'Davomat yuborilgan va muzlatilgan!'}</h4>
                    <p>${expired
                        ? 'Keyingi dars vaqti o\'tgan — endi tahrirlash mumkin emas.'
                        : 'Tahrirlash bosilsa Telegramdagi xabarlar o\'chiriladi va davomat ochiladi.' + left}</p>
                </div>
                ${canEdit ? `<button class="att-lock-edit-btn" onclick="TeacherStaffAttendance.unlock()"><i class="fas fa-edit"></i> Tahrirlash</button>` : ''}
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
            const gateLocked = this._isGateLocked(person);
            const disabledAttr = (this._lockStatus.locked || isFrozen || gateLocked) ? 'disabled' : '';
            const disabledStyle = (this._lockStatus.locked || isFrozen || gateLocked) ? 'opacity: 0.5; cursor: not-allowed;' : 'cursor: pointer;';

            return `
                <tr style="border-bottom: 1px solid var(--border-color); ${isFrozen ? 'background: rgba(255,59,48,0.02);' : ''}">
                    <td style="padding: 15px; color: var(--text-muted); font-weight: 600; font-size: 0.85rem;">${index + 1}</td>
                    <td style="padding: 15px;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <div style="width: 40px; height: 40px; border-radius: 50%; background: var(--bg-hover); color: var(--text-primary); display: flex; align-items: center; justify-content: center; font-weight: 700; flex-shrink: 0; overflow: hidden; border: 1px solid var(--border-color);">
                                ${person.avatar ? (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(person.avatar) ? `<video src="${person.avatar}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;display:block;"></video>` : `<img src="${person.avatar}" style="width:100%;height:100%;object-fit:cover;" />`) : initial}
                            </div>
                            <div style="min-width: 0;">
                                <div style="${nameStyle} font-weight: 600; color: var(--text-primary); font-size: 0.9rem;" title="${person.fullName}">
                                    ${person.fullName}
                                    ${isFrozen ? '<i class="fas fa-lock" style="color: #ff3b30; margin-left: 6px; font-size: 0.75rem;"></i>' : ''}
                                </div>
                                <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 4px;">
                                    ${person.phone || (this._currentType === 'teachers' ? person.subject : person.position) || ''}
                                </div>
                                ${gateLocked ? `<div style="margin-top:6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                    <span style="font-size:0.72rem;color:#ff9500;font-weight:600;"><i class="fas fa-lock"></i> Bugun ${this._currentType === 'teachers' ? 'dars' : 'ish'} kuni emas</span>
                                    <button type="button" onclick="TeacherStaffAttendance.unlockGate('${person._id}')" ${this._lockStatus.locked ? 'disabled' : ''}
                                        style="font-size:0.72rem;font-weight:700;padding:4px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-hover);color:var(--text-primary);cursor:pointer;">
                                        <i class="fas fa-lock-open"></i> Qulfni ochish
                                    </button>
                                </div>` : ''}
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
            <div class="ts-stats">
                <div class="ts-stat-card"><div class="ts-stat-value" style="color: var(--text-primary);">${stats.total}</div><div class="ts-stat-label">Jami</div></div>
                <div class="ts-stat-card"><div class="ts-stat-value" style="color: #34c759;">${stats.present}</div><div class="ts-stat-label">Keldi</div></div>
                <div class="ts-stat-card"><div class="ts-stat-value" style="color: #ff9500;">${stats.reason}</div><div class="ts-stat-label">Sababli</div></div>
                <div class="ts-stat-card"><div class="ts-stat-value" style="color: #ff3b30;">${stats.absent}</div><div class="ts-stat-label">Kelmadi</div></div>
                <div class="ts-stat-card"><div class="ts-stat-value" style="color: var(--text-muted);">${stats.notMarked}</div><div class="ts-stat-label">Belgilanmagan</div></div>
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
        // Tab almashsa boshqa bot kartasi darhol yashirinadi,
        // o'z kartasi render tugagach slotga chiqadi
        if (typeof window.syncStaffBotCardVisibility === 'function') window.syncStaffBotCardVisibility();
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

        if (this._isGateLocked(person)) {
            this._toast(`Bugun ${this._currentType === 'teachers' ? 'dars' : 'ish'} kuni emas. Avval qulfni oching.`);
            return;
        }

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
            type: entityType,
            scheduleGate: true,
            scheduleOverride: this._gateUnlocked.has(this._gateKey(person))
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
                this._toast(`${res.message || '✅ Telegramga muvaffaqiyatli yuborildi!'}\n${ch} · ${per}\n🔒 Davomat muzlatildi. ${typeof attLockDeadlineText === 'function' ? attLockDeadlineText(res.lock) : 'Keyingi darsgacha tahrirlash mumkin.'}`, 'success');
                await this.loadData();
                this.render();
            } else if (res.networkError || res.timeout) {
                this._toast('❌ ' + res.message + '\nQayta yuborishdan oldin Telegram guruhda xabar kelganini tekshiring (takror ketmasligi uchun).');
                await this.loadData(); this.render();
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
        const warn = (typeof attLockWarnText === 'function') ? attLockWarnText(this._lockStatus.lock) : 'Diqqat! Telegramdagi xabarlar o\'chiriladi. Davom etasizmi?';
        if (!(await appConfirm(warn))) return;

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
