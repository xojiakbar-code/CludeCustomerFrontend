// ============================================================
// DAVOMAT MODAL - v5.1 (BATCH SAVE & CSS FIXED)
// ⭐ Pastki tugmalar (Bekor qilish / Saqlash) CSS konfliktlaridan tozalandi
// ⭐ Barcha o'quvchilar bitta so'rovda saqlanadi (Tez va xatosiz)
// ⭐ Bekor qilish tugmasi har doim ko'rinadi
// ============================================================

const DavomatModal = {
    _currentGroup: null,
    _students: [],
    _attendanceData: new Map(),
    _currentDate: null,
    _onSave: null,
    _isSaving: false,
    _isManuallyUnlocked: false,
    _isSending: false,
    _isLocked: false,
    _lock: null,
    _groupId: null,

    ICONS: {
        present: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><polyline points="20 6 9 17 4 12"/></svg>`,
        reason: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
        absent: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
        save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
        users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="20" height="20"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
        calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
        spinner: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" width="16" height="16" class="dm-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>`,
        check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><polyline points="20 6 9 17 4 12"/></svg>`,
        lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
        unlock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>`
    },

    async open({ groupId, date, onSave }) {
        this._currentDate = date || new Date().toISOString().split('T')[0];
        this._onSave = onSave;
        this._isSaving = false;
        this._attendanceData = new Map();
        this._isManuallyUnlocked = false;
        this._isSending = false;
        this._isLocked = false;
        this._lock = null;
        this._groupId = groupId;

        this._buildLoadingModal();

        try {
            const groupRes = await API.getGroup(groupId);
            if (!groupRes.success) {
                this.close();
                showToast('Guruh topilmadi!', 'error');
                return;
            }

            this._currentGroup = groupRes.data;
            this._students = groupRes.data.studentDetails || [];

            if (this._students.length === 0) {
                this.close();
                showToast('Bu guruhda o\'quvchilar yo\'q!', 'error');
                return;
            }

            await Promise.all([
                this._loadExistingAttendance(groupId, this._currentDate),
                this._loadLockStatus(groupId, this._currentDate)
            ]);
            this._buildModal();

        } catch (error) {
            console.error('❌ Davomat modal xatosi:', error);
            this.close();
            showToast('Tarmoq xatosi!', 'error');
        }
    },

    _buildLoadingModal() {
        const oldModal = document.getElementById('davomatModal');
        if (oldModal) oldModal.remove();

        const modal = document.createElement('div');
        modal.id = 'davomatModal';
        modal.className = 'davomat-modal-overlay active';
        modal.innerHTML = `
            <div class="davomat-modal-content">
                <div class="davomat-loading">
                    <div class="loading-spinner"></div>
                    <p>Yuklanmoqda...</p>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
    },

    async _loadExistingAttendance(groupId, date) {
        try {
            const res = await API.getAttendances({ groupId, date, type: 'student' });
            this._attendanceData = new Map();
            if (res.success && Array.isArray(res.data)) {
                res.data.forEach(att => {
                    if (att.studentId) {
                        this._attendanceData.set(String(att.studentId), {
                            attendance: att.attendance || 'not_marked',
                            reason: att.reason || ''
                        });
                    }
                });
            }
        } catch (error) {
            this._attendanceData = new Map();
        }
    },

    async _loadLockStatus(groupId, date) {
        try {
            const res = await API.get(`/api/groups/${groupId}/attendance/lock-status`, { date }, false);
            if (res && res.success && res.locked) {
                this._lock = res.lock;
                this._isLocked = true;
            } else {
                this._lock = null;
                this._isLocked = false;
            }
        } catch (e) {
            this._lock = null;
            this._isLocked = false;
        }
    },

    _lockBannerHtml() {
        if (!this._isLocked) return '';
        const info = (typeof attLockInfo === 'function') ? attLockInfo(this._lock) : null;
        const expired = !!(info && info.expired);
        const left = info && !expired
            ? ` <b>${typeof attLockDeadlineText === 'function' ? attLockDeadlineText(this._lock) : 'Keyingi darsgacha tahrirlash mumkin.'}</b>`
            : '';
        return `
            <div class="att-lock-banner ${expired ? 'expired' : ''}" style="margin: 14px 16px 0;">
                <div class="att-lock-icon">${this.ICONS.lock}</div>
                <div class="att-lock-text">
                    <h4>${expired ? 'Davomat to\'liq muzlagan!' : 'Davomat yuborilgan va muzlatilgan!'}</h4>
                    <p>${expired
                        ? 'Keyingi dars vaqti o\'tgan — endi tahrirlash mumkin emas.'
                        : 'Tahrirlash bosilsa Telegramdagi xabarlar o\'chiriladi va davomat ochiladi.' + left}</p>
                </div>
                ${(!info || info.canEdit) ? `<button type="button" class="att-lock-edit-btn" id="davomatUnlockBtn"><i class="fas fa-edit"></i> Tahrirlash</button>` : ''}
            </div>`;
    },

    async _handleUnlock() {
        const warn = (typeof attLockWarnText === 'function')
            ? attLockWarnText(this._lock)
            : 'Diqqat! Telegramdagi xabarlar o\'chiriladi. Davom etasizmi?';
        if (typeof appConfirm === 'function' && !(await appConfirm(warn))) return;
        const btn = document.getElementById('davomatUnlockBtn');
        if (btn) { btn.disabled = true; btn.innerHTML = `${this.ICONS.spinner} Ochilmoqda...`; }
        try {
            const res = await API.post('/api/attendances/unlock', {
                date: this._currentDate,
                lockType: 'students',
                groupId: this._groupId
            });
            if (res && res.success) {
                showToast('✅ Tahrirlash uchun ochildi! Telegramdagi xabarlar o\'chirildi.', 'success');
                this._isLocked = false;
                this._lock = null;
                this._buildModal();
                if (typeof this._onSave === 'function') {
                    await this._onSave({ groupId: this._groupId, date: this._currentDate, unlocked: true });
                }
            } else {
                showToast('❌ ' + ((res && res.message) || 'Ochib bo\'lmadi!'), 'error');
                if (res && res.editExpired) { this._lock = res.lock || this._lock; this._buildModal(); }
                else if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-edit"></i> Tahrirlash'; }
            }
        } catch (error) {
            showToast('❌ Tarmoq xatosi: ' + (error.message || error), 'error');
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-edit"></i> Tahrirlash'; }
        }
    },

    _buildModal() {
        const oldModal = document.getElementById('davomatModal');
        if (oldModal) oldModal.remove();

        const group = this._currentGroup;
        const students = this._students;
        const date = this._currentDate;

        const dayNames = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
        const dayName = this._getDayName(date, dayNames);
        const DAY = { yakshanba:0, sunday:0, sun:0, dushanba:1, monday:1, mon:1, seshanba:2, tuesday:2, tue:2, chorshanba:3, wednesday:3, wed:3, payshanba:4, thursday:4, thu:4, juma:5, friday:5, fri:5, shanba:6, saturday:6, sat:6 };
        const wd = dayNames.indexOf(dayName);
        let sched = group.schedule || [];
        if (typeof sched === 'string') { try { sched = JSON.parse(sched); } catch (e) { sched = []; } }
        const todayLessons = (Array.isArray(sched) ? sched : []).filter(l => {
            const raw = (l && typeof l === 'object') ? (l.day ?? l.kun ?? l.weekday ?? l.dayName ?? l.dayIndex) : l;
            if (raw === undefined || raw === null) return false;
            const key = String(raw).trim().toLowerCase().replace(/['’`]/g, '');
            const idx = DAY[key] ?? (/^[0-7]$/.test(key) ? (key === '7' ? 0 : +key) : null);
            return idx === wd;
        });
        const hasGroupLesson = todayLessons.length > 0;

        const modal = document.createElement('div');
        modal.id = 'davomatModal';
        modal.className = 'davomat-modal-overlay active';

        // ⭐ QULF TEKSHIRUVI
        if (!hasGroupLesson && !this._isManuallyUnlocked) {
            modal.innerHTML = `
                <div class="davomat-modal-content">
                    <div class="davomat-modal-header">
                        <div class="davomat-modal-title">
                            <div class="davomat-modal-icon" style="background:var(--bg-hover); color:var(--text-muted);">${this.ICONS.lock}</div>
                            <div>
                                <h3>${this._escapeHtml(group.name)}</h3>
                                <p class="davomat-modal-subtitle">${this.ICONS.calendar} ${this._formatDate(date)}</p>
                            </div>
                        </div>
                        <button class="davomat-modal-close" type="button" id="davomatCloseBtn">×</button>
                    </div>
                    <div class="davomat-modal-body" style="display:flex; flex-direction:column; align-items:center; justify-content:center; padding: 50px 20px; text-align:center;">
                        <div style="width:80px; height:80px; border-radius:50%; background:var(--bg-hover); display:flex; align-items:center; justify-content:center; margin-bottom:20px;">
                            <i class="fas fa-lock" style="font-size: 2.5rem; color: var(--text-muted);"></i>
                        </div>
                        <h3 style="margin-bottom: 10px; font-size:1.2rem; color:var(--text-primary);">Bugun dars kuni emas</h3>
                        <p style="color: var(--text-muted); margin-bottom: 24px; font-size:0.9rem;">Bu kunga (${dayName}) guruh uchun dars jadvali kiritilmagan.<br>Davomat qilish uchun vaqtincha qulfni ochishingiz mumkin.</p>
                        <button class="btn-primary" onclick="DavomatModal.unlockManually()" style="width: auto; padding: 12px 24px; font-weight:600; display:inline-flex; align-items:center; gap:8px; cursor:pointer; background:var(--text-primary); color:var(--bg-primary); border:none; border-radius:8px;">
                            ${this.ICONS.unlock} Qulfni ochish
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
            document.body.style.overflow = 'hidden';
            this._setupEventListeners();
            return;
        }

        // ⭐ DARS BOR BO'LSA
        const stats = this._calculateStats();
        modal.innerHTML = `
            <div class="davomat-modal-content">
                <div class="davomat-modal-header">
                    <div class="davomat-modal-title">
                        <div class="davomat-modal-icon">${this.ICONS.users}</div>
                        <div>
                            <h3>${this._escapeHtml(group.name)}</h3>
                            <p class="davomat-modal-subtitle">${this.ICONS.calendar} ${this._formatDate(date)}</p>
                        </div>
                    </div>
                    <button class="davomat-modal-close" type="button" id="davomatCloseBtn">×</button>
                </div>

                ${this._lockBannerHtml()}
                <div class="davomat-modal-body">
                    <div class="davomat-stats">
                        <div class="davomat-stat davomat-stat-total"><span class="davomat-stat-value" id="dmStatTotal">${stats.total}</span><span class="davomat-stat-label">Jami</span></div>
                        <div class="davomat-stat davomat-stat-present"><span class="davomat-stat-value" id="dmStatPresent">${stats.present}</span><span class="davomat-stat-label">Keldi</span></div>
                        <div class="davomat-stat davomat-stat-reason"><span class="davomat-stat-value" id="dmStatReason">${stats.reason}</span><span class="davomat-stat-label">Sababli</span></div>
                        <div class="davomat-stat davomat-stat-absent"><span class="davomat-stat-value" id="dmStatAbsent">${stats.absent}</span><span class="davomat-stat-label">Kelmadi</span></div>
                        <div class="davomat-stat davomat-stat-notmarked"><span class="davomat-stat-value" id="dmStatNotMarked">${stats.notMarked}</span><span class="davomat-stat-label">Belgilanmagan</span></div>
                    </div>

                    <div class="davomat-table-wrapper">
                        <table class="davomat-table">
                            <thead>
                                <tr>
                                    <th style="width: 50px;">#</th>
                                    <th>O'quvchi</th>
                                    <th style="width: 70px; text-align:center;">Keldi</th>
                                    <th style="width: 70px; text-align:center;">Sababli</th>
                                    <th style="width: 70px; text-align:center;">Kelmadi</th>
                                </tr>
                            </thead>
                            <tbody id="davomatTableBody">
                                ${students.map((student, index) => {
                                    const sid = String(student._id);
                                    const data = this._attendanceData.get(sid) || { attendance: 'not_marked', reason: '' };
                                    return this._renderTableRow(student, index, data);
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- ⭐ TUZATILDI: Tugmalarga width:auto !important; flex:none !important; qo'shildi -->
                <div class="davomat-modal-footer" style="display:flex; justify-content:flex-end; align-items:center; flex-wrap:wrap; gap:10px; padding:16px 24px; border-top:1px solid var(--g-card-border);">
                    <div class="davomat-save-status" id="dmSaveStatus" style="display:none; margin-right:auto;"></div>
                    
                    <button class="btn-secondary" type="button" id="davomatCancelBtn" 
                            style="width:auto !important; flex:none !important; padding: 10px 20px; font-size: 0.85rem; font-weight: 600; border-radius: 8px; cursor: pointer; white-space:nowrap;">
                        Bekor qilish
                    </button>
                    
                    ${this._isLocked ? '' : `<button class="btn-secondary" type="button" id="davomatSendBtn"
                            style="width:auto !important; flex:none !important; padding: 10px 20px; font-size: 0.85rem; font-weight: 600; border-radius: 8px; cursor: pointer; display:flex; align-items:center; gap:8px; white-space:nowrap;">
                        <i class="fab fa-telegram-plane"></i> Telegramga yuborish
                    </button>

                    <button class="btn-primary" type="button" id="davomatSaveBtn" 
                            style="width:auto !important; flex:none !important; padding: 10px 20px; font-size: 0.85rem; font-weight: 600; border-radius: 8px; cursor: pointer; display:flex; align-items:center; gap:8px; white-space:nowrap;">
                        ${this.ICONS.save} Saqlash
                    </button>`}
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        this._setupEventListeners();
    },

    async unlockManually() {
        if (typeof appConfirm === 'function'
            && !(await appConfirm('Bugun bu guruhda dars kuni emas. Qulfni ochib davomat belgilaysizmi?'))) return;
        this._isManuallyUnlocked = true;
        this._buildModal();
    },

    _getDayName(dateStr, dayNames) {
        const m = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
        const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(dateStr);
        return dayNames[d.getDay()];
    },

    _renderTableRow(student, index, data) {
        const studentId = String(student._id);
        const currentStatus = data.attendance || 'not_marked';
        const initial = (student.fullName || 'A').charAt(0).toUpperCase();

        const avatarHtml = student.avatar
            ? (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(student.avatar)
                ? `<video src="${student.avatar}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;"></video>`
                : `<img src="${student.avatar}" alt="" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" /><span style="display:none;">${initial}</span>`)
            : initial;

        const isFrozen = student.status === 'frozen' || student.status === 'inactive';
        const disabledAttr = (isFrozen || this._isLocked) ? 'disabled' : '';
        const disabledStyle = (isFrozen || this._isLocked) ? 'opacity: 0.4; cursor: not-allowed;' : '';

        return `
            <tr class="davomat-row" data-student-id="${studentId}" style="${isFrozen ? 'background: rgba(255,59,48,0.03);' : ''}">
                <td class="davomat-row-num">${index + 1}</td>
                <td class="davomat-row-name">
                    <div class="davomat-student-info">
                        <div class="davomat-student-avatar">${avatarHtml}</div>
                        <span>${this._escapeHtml(student.fullName)} ${isFrozen ? '<i class="fas fa-lock" style="color:#ff3b30;font-size:0.7rem;margin-left:4px;"></i>' : ''}</span>
                    </div>
                </td>
                <td class="davomat-row-radio"><button type="button" class="dm-status-btn dm-status-present ${currentStatus === 'present' ? 'active' : ''}" data-student-id="${studentId}" data-status="present" ${disabledAttr} style="${disabledStyle}">${this.ICONS.present}</button></td>
                <td class="davomat-row-radio"><button type="button" class="dm-status-btn dm-status-reason ${currentStatus === 'absent_reason' ? 'active' : ''}" data-student-id="${studentId}" data-status="absent_reason" ${disabledAttr} style="${disabledStyle}">${this.ICONS.reason}</button></td>
                <td class="davomat-row-radio"><button type="button" class="dm-status-btn dm-status-absent ${currentStatus === 'absent' ? 'active' : ''}" data-student-id="${studentId}" data-status="absent" ${disabledAttr} style="${disabledStyle}">${this.ICONS.absent}</button></td>
            </tr>
        `;
    },

    _setupEventListeners() {
        const modal = document.getElementById('davomatModal');
        if (!modal) return;

        const closeBtn = document.getElementById('davomatCloseBtn');
        if (closeBtn) closeBtn.addEventListener('click', () => this.close());

        const cancelBtn = document.getElementById('davomatCancelBtn');
        if (cancelBtn) cancelBtn.addEventListener('click', () => this.close());

        const saveBtn = document.getElementById('davomatSaveBtn');
        if (saveBtn) saveBtn.addEventListener('click', () => this._handleSave());

        const sendBtn = document.getElementById('davomatSendBtn');
        if (sendBtn) sendBtn.addEventListener('click', () => this._handleSendTelegram());

        const unlockBtn = document.getElementById('davomatUnlockBtn');
        if (unlockBtn) unlockBtn.addEventListener('click', () => this._handleUnlock());

        modal.querySelectorAll('.dm-status-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this._handleStatusClick(btn);
            });
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.close();
        });

        document.addEventListener('keydown', this._escHandler = (e) => {
            if (e.key === 'Escape') this.close();
        });
    },

    async _handleStatusClick(btn) {
        if (btn.disabled) return;

        const studentId = String(btn.dataset.studentId);
        const status = btn.dataset.status;
        const row = btn.closest('.davomat-row');
        
        if (!row) return;

        row.querySelectorAll('.dm-status-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        if (status === 'absent_reason') {
            const reason = await this._promptReason();
            
            if (reason === null || !reason.trim()) {
                if (reason !== null) showToast('Sabab yozilishi shart!', 'error');
                this._attendanceData.delete(studentId);
                row.querySelectorAll('.dm-status-btn').forEach(b => b.classList.remove('active'));
                
                const existing = this._attendanceData.get(studentId);
                if (existing) {
                    const activeBtn = row.querySelector(`.dm-status-btn[data-status="${existing.attendance}"]`);
                    if (activeBtn) activeBtn.classList.add('active');
                }
                this._updateStats();
                return;
            }

            this._attendanceData.set(studentId, { attendance: status, reason: reason.trim() });
        } else {
            this._attendanceData.set(studentId, { attendance: status, reason: '' });
        }

        this._updateStats();
    },

    _promptReason() {
        return new Promise((resolve) => {
            const oldPrompt = document.getElementById('dmReasonPrompt');
            if (oldPrompt) oldPrompt.remove();

            const promptModal = document.createElement('div');
            promptModal.id = 'dmReasonPrompt';
            promptModal.className = 'dm-reason-overlay active';
            promptModal.innerHTML = `
                <div class="dm-reason-content">
                    <div class="dm-reason-header"><h4>${this.ICONS.reason} Sababni kiriting</h4></div>
                    <div class="dm-reason-body">
                        <input type="text" id="dmReasonInput" placeholder="Sababni yozing..." maxlength="100" autocomplete="off" />
                    </div>
                    <div class="dm-reason-footer">
                        <button type="button" class="btn-secondary" id="dmReasonCancel" style="width:auto !important; flex:none !important;">Bekor qilish</button>
                        <button type="button" class="btn-primary" id="dmReasonOk" style="width:auto !important; flex:none !important;">${this.ICONS.check} Saqlash</button>
                    </div>
                </div>
            `;
            document.body.appendChild(promptModal);

            const input = document.getElementById('dmReasonInput');
            const cancelBtn = document.getElementById('dmReasonCancel');
            const okBtn = document.getElementById('dmReasonOk');

            setTimeout(() => input.focus(), 100);

            const handleCancel = () => { promptModal.remove(); resolve(null); };
            const handleOk = () => { const value = input.value.trim(); promptModal.remove(); resolve(value); };

            cancelBtn.addEventListener('click', handleCancel);
            okBtn.addEventListener('click', handleOk);

            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') { e.preventDefault(); handleOk(); }
                else if (e.key === 'Escape') { e.preventDefault(); handleCancel(); }
            });
            promptModal.addEventListener('click', (e) => { if (e.target === promptModal) handleCancel(); });
        });
    },

    _calculateStats() {
        let present = 0, reason = 0, absent = 0, notMarked = 0;
        this._students.forEach(student => {
            const sid = String(student._id);
            const data = this._attendanceData.get(sid);
            const status = data?.attendance || 'not_marked';
            if (status === 'present') present++;
            else if (status === 'absent_reason') reason++;
            else if (status === 'absent') absent++;
            else notMarked++;
        });
        return { total: this._students.length, present, reason, absent, notMarked };
    },

    _updateStats() {
        const stats = this._calculateStats();
        const totalEl = document.getElementById('dmStatTotal');
        const presentEl = document.getElementById('dmStatPresent');
        const reasonEl = document.getElementById('dmStatReason');
        const absentEl = document.getElementById('dmStatAbsent');
        const notMarkedEl = document.getElementById('dmStatNotMarked');

        if (totalEl) totalEl.textContent = stats.total;
        if (presentEl) presentEl.textContent = stats.present;
        if (reasonEl) reasonEl.textContent = stats.reason;
        if (absentEl) absentEl.textContent = stats.absent;
        if (notMarkedEl) notMarkedEl.textContent = stats.notMarked;
    },

    async _handleSave() {
        if (this._isSaving || this._isLocked) return;

        const stats = this._calculateStats();
        if (stats.present === 0 && stats.reason === 0 && stats.absent === 0) {
            showToast('Hech kim belgilanmagan!', 'error');
            return;
        }

        let hasValidationError = false;
        const attendanceList = [];

        this._students.forEach(s => {
            const data = this._attendanceData.get(String(s._id));
            if (data && data.attendance !== 'not_marked') {
                if (data.attendance === 'absent_reason' && (!data.reason || data.reason.trim() === '')) {
                    showToast(`❌ ${s.fullName}: Sabab yozilishi shart!`, 'error');
                    hasValidationError = true;
                }
                attendanceList.push({
                    studentId: String(s._id),
                    attendance: data.attendance,
                    reason: data.reason || ''
                });
            }
        });

        if (hasValidationError) return;

        this._isSaving = true;

        const saveBtn = document.getElementById('davomatSaveBtn');
        const saveStatus = document.getElementById('dmSaveStatus');
        const originalHtml = saveBtn ? saveBtn.innerHTML : '';

        if (saveBtn) { saveBtn.disabled = true; saveBtn.innerHTML = `${this.ICONS.spinner} Saqlanmoqda...`; }
        if (saveStatus) { saveStatus.className = 'davomat-save-status loading'; saveStatus.innerHTML = `${this.ICONS.spinner} Saqlanmoqda...`; saveStatus.style.display = 'flex'; }

        try {
            const groupId = this._currentGroup._id;
            const date = this._currentDate;

            const res = await API.post(`/api/groups/${groupId}/attendance/save`, {
                date: date,
                attendance: attendanceList,
                scheduleGate: true,
                scheduleOverride: this._isManuallyUnlocked
            });

            if (res.success) {
                if (saveStatus) { saveStatus.className = 'davomat-save-status success'; saveStatus.innerHTML = `${this.ICONS.check} Saqlandi!`; }
                if (saveBtn) saveBtn.innerHTML = `${this.ICONS.check} Saqlandi!`;

                showToast(`✅ ${res.savedCount} ta o'quvchi davomati saqlandi!`, 'success');

                if (typeof this._onSave === 'function') {
                    await this._onSave({ groupId, date, stats });
                }

                setTimeout(() => { this.close(); }, 800);
            } else {
                if (saveStatus) { saveStatus.className = 'davomat-save-status error'; saveStatus.innerHTML = `❌ Xatolik!`; }
                showToast(res.message || 'Saqlashda xatolik yuz berdi!', 'error');
                if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = originalHtml; }
            }

        } catch (error) {
            console.error('❌ Saqlash xatosi:', error);
            if (saveStatus) { saveStatus.className = 'davomat-save-status error'; saveStatus.innerHTML = `❌ Xato!`; }
            showToast('Tarmoq xatosi! Qayta urinib ko\'ring.', 'error');
            if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = originalHtml; }
        } finally {
            this._isSaving = false;
            setTimeout(() => {
                if (saveStatus) saveStatus.style.display = 'none';
            }, 2000);
        }
    },

    // Saqlash + Telegramga yuborish: avval davomat bazaga yoziladi,
    // keyin /attendance/send chaqiriladi; natija toast bilan chiqadi,
    // muvaffaqiyatda modal qulflanadi (tugmalar o'chadi).
    async _handleSendTelegram() {
        if (this._isSending || this._isSaving || this._isLocked) return;

        const stats = this._calculateStats();
        if (stats.present === 0 && stats.reason === 0 && stats.absent === 0) {
            showToast('Hech kim belgilanmagan!', 'error');
            return;
        }
        if (stats.notMarked > 0 && typeof appConfirm === 'function') {
            if (!(await appConfirm(`${stats.notMarked} ta o'quvchi belgilanmagan. Baribir Telegramga yuborishni xohlaysizmi?`))) return;
        }

        const attendanceList = [];
        let hasValidationError = false;
        this._students.forEach(st => {
            const data = this._attendanceData.get(String(st._id));
            if (data && data.attendance !== 'not_marked') {
                if (data.attendance === 'absent_reason' && (!data.reason || data.reason.trim() === '')) {
                    showToast(`❌ ${st.fullName}: Sabab yozilishi shart!`, 'error');
                    hasValidationError = true;
                }
                attendanceList.push({ studentId: String(st._id), attendance: data.attendance, reason: data.reason || '' });
            }
        });
        if (hasValidationError) return;

        this._isSending = true;
        const sendBtn = document.getElementById('davomatSendBtn');
        const saveBtn = document.getElementById('davomatSaveBtn');
        const saveStatus = document.getElementById('dmSaveStatus');
        const originalHtml = sendBtn ? sendBtn.innerHTML : '';
        if (sendBtn) { sendBtn.disabled = true; sendBtn.innerHTML = `${this.ICONS.spinner} Yuborilmoqda...`; }
        if (saveBtn) saveBtn.disabled = true;
        if (saveStatus) { saveStatus.className = 'davomat-save-status loading'; saveStatus.innerHTML = `${this.ICONS.spinner} Yuborilmoqda...`; saveStatus.style.display = 'flex'; }

        try {
            const groupId = this._currentGroup._id;
            const date = this._currentDate;

            const saveRes = await API.post(`/api/groups/${groupId}/attendance/save`, { date, attendance: attendanceList, scheduleGate: true, scheduleOverride: this._isManuallyUnlocked });
            if (!saveRes.success) {
                showToast('❌ Saqlanmadi: ' + (saveRes.message || 'xatolik'), 'error');
                return;
            }

            const res = await API.post(`/api/groups/${groupId}/attendance/send`, { date, attendance: attendanceList });
            if (res.success) {
                const r = res.result || {};
                let msg = '✅ Davomat Telegramga yuborildi!';
                msg += `\n📢 Kanal/guruh: ${r.channel?.sent || r.group?.sent ? '✅' : '—'}`;
                msg += `\n👥 O'quvchilar: ${r.students?.sent || 0} yuborildi`;
                if (r.students?.failed > 0) msg += `, ${r.students.failed} xato`;
                if (r.students?.skipped > 0) msg += `, ${r.students.skipped} o'tkazildi (botga ulanmagan)`;
                msg += `\n👨‍🏫 O'qituvchi: ${r.teacher?.sent ? '✅' : '—'}`;
                showToast(msg + '\n🔒 Davomat muzlatildi. ' + (typeof attLockDeadlineText === 'function' ? attLockDeadlineText(res.lock) : 'Keyingi darsgacha tahrirlash mumkin.'), 'success');
                this._isLocked = true;
                this._lock = res.lock || { sentAt: new Date().toISOString(), lockedAt: new Date().toISOString() };
                if (typeof this._onSave === 'function') await this._onSave({ groupId, date, stats });
                this._buildModal();
            } else {
                showToast('❌ ' + (res.message || 'Telegramga yuborishda xatolik!') + ((res.error && !(res.message||'').includes(res.error)) ? ` (${res.error})` : '') + ((res.result?.channel?.error && !(res.message||'').includes(res.result.channel.error)) ? `\nKanal: ${res.result.channel.error}` : ''), 'error');
                if (saveStatus) { saveStatus.className = 'davomat-save-status error'; saveStatus.innerHTML = '❌ Yuborilmadi'; }
            }
        } catch (error) {
            console.error('❌ Telegramga yuborish xatosi:', error);
            showToast('❌ Tarmoq xatosi: ' + (error.message || error), 'error');
        } finally {
            this._isSending = false;
            if (!this._isLocked) {
                if (sendBtn) { sendBtn.disabled = false; sendBtn.innerHTML = originalHtml; }
                if (saveBtn) saveBtn.disabled = false;
            } else if (sendBtn) {
                sendBtn.innerHTML = `${this.ICONS.lock} Yuborildi`;
            }
        }
    },

    close() {
        const modal = document.getElementById('davomatModal');
        if (modal) modal.remove();
        const promptModal = document.getElementById('dmReasonPrompt');
        if (promptModal) promptModal.remove();
        if (this._escHandler) { document.removeEventListener('keydown', this._escHandler); this._escHandler = null; }
        document.body.style.overflow = '';
        setTimeout(() => {
            this._currentGroup = null; this._students = []; this._attendanceData = new Map();
            this._currentDate = null; this._onSave = null; this._isManuallyUnlocked = false;
        }, 300);
    },

    _escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },

    _formatDate(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        const months = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
        return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    }
};

window.DavomatModal = DavomatModal;
console.log('✅ davomat-modal.js yuklandi (v5.1 — CSS konfliktlar tuzatildi)');
