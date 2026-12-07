// ============================================================
// LESSON NOTIFICATIONS - DARS XABARLARI (Frontend)
// 📍 Joy: js/lesson-notifications.js
// 🎯 Vazifa: Dars boshlanish/tugash xabarlari tarixini ko'rsatish
//    va ularni boshqarish (o'chirish, qayta yuborish)
// ============================================================

const LessonNotifications = {
    // ═══════════════════════════════════════════════════════
    // STATE
    // ═══════════════════════════════════════════════════════
    notifications: [],
    currentFilter: 'all',
    currentDate: new Date().toISOString().split('T')[0],
    _refreshInterval: null,
    _isLoading: false,

    // ═══════════════════════════════════════════════════════
    // INIT
    // ═══════════════════════════════════════════════════════
    init(containerId = 'lessonNotificationsContainer') {
        console.log('🚀 Lesson Notifications yuklanmoqda...');

        const container = document.getElementById(containerId);
        if (!container) {
            console.warn('⚠️ Container topilmadi:', containerId);
            return;
        }

        this.containerId = containerId;
        this.renderSkeleton(container);

        // ⭐ Event listenerlar
        this.setupListeners();

        // ⭐ Avtomatik yuklash
        this.loadData();

        // ⭐ Har 60 sek yangilash
        if (this._refreshInterval) clearInterval(this._refreshInterval);
        this._refreshInterval = setInterval(() => this.loadData(), 60000);
    },

    // ═══════════════════════════════════════════════════════
    // SKELETON (YUKLANMOQDA)
    // ═══════════════════════════════════════════════════════
    renderSkeleton(container) {
        container.innerHTML = `
            <div class="lesson-notifications-header">
                <div class="lesson-notifications-title">
                    <i class="fas fa-bell"></i>
                    <span>Dars xabarlari</span>
                    <span class="lesson-notifications-count" id="lessonNotifCount">0</span>
                </div>
                <div class="lesson-notifications-actions">
                    <input type="date" id="lessonNotifDate" value="${this.currentDate}" />
                    <button class="btn-refresh-small" id="lessonNotifRefresh" type="button">
                        <i class="fas fa-sync-alt"></i>
                    </button>
                </div>
            </div>

            <div class="lesson-notifications-filters" id="lessonNotifFilters">
                <button class="filter-pill active" data-filter="all" type="button">Barchasi</button>
                <button class="filter-pill" data-filter="start" type="button">Dars boshlanish</button>
                <button class="filter-pill" data-filter="end" type="button">Dars tugash</button>
                <button class="filter-pill" data-filter="failed" type="button">Xatolik</button>
            </div>

            <div class="lesson-notifications-list" id="lessonNotifList">
                <div class="lesson-notif-loading">
                    <div class="loading-spinner"></div>
                    <p>Yuklanmoqda...</p>
                </div>
            </div>
        `;
    },

    // ═══════════════════════════════════════════════════════
    // EVENT LISTENERLAR
    // ═══════════════════════════════════════════════════════
    setupListeners() {
        // ⭐ Date filter
        const dateInput = document.getElementById('lessonNotifDate');
        if (dateInput) {
            dateInput.addEventListener('change', (e) => {
                this.currentDate = e.target.value;
                this.loadData();
            });
        }

        // ⭐ Refresh tugmasi
        const refreshBtn = document.getElementById('lessonNotifRefresh');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.loadData(true));
        }

        // ⭐ Filter tugmalari
        const filters = document.getElementById('lessonNotifFilters');
        if (filters) {
            filters.querySelectorAll('.filter-pill').forEach(btn => {
                btn.addEventListener('click', () => {
                    this.currentFilter = btn.dataset.filter;
                    filters.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    this.renderList();
                });
            });
        }
    },

    // ═══════════════════════════════════════════════════════
    // MA'LUMOTLARNI YUKLASH
    // ═══════════════════════════════════════════════════════
    async loadData(showToast = false) {
        if (this._isLoading) return;
        this._isLoading = true;

        try {
            const token = Auth.getToken();
            if (!token) {
                this._isLoading = false;
                return;
            }

            const url = `${API.baseURL}/api/lesson-notifications?date=${this.currentDate}`;
            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();

            if (data.success) {
                this.notifications = data.data || [];
                this.renderList();
                this.updateCount();

                if (showToast) {
                    this.showToast('Yangilandi!', 'success');
                }
            } else {
                console.warn('⚠️ Xabarlar yuklanmadi:', data.message);
                this.renderEmpty('Ma\'lumotlar yuklanmadi');
            }

        } catch (error) {
            console.error('❌ Load xatosi:', error);
            this.renderEmpty('Tarmoq xatosi!');
        } finally {
            this._isLoading = false;
        }
    },

    // ═══════════════════════════════════════════════════════
    // LIST RENDER
    // ═══════════════════════════════════════════════════════
    renderList() {
        const listEl = document.getElementById('lessonNotifList');
        if (!listEl) return;

        let filtered = this.notifications.slice();

        // ⭐ Filter
        if (this.currentFilter === 'start') {
            filtered = filtered.filter(n => n.type === 'start');
        } else if (this.currentFilter === 'end') {
            filtered = filtered.filter(n => n.type === 'end');
        } else if (this.currentFilter === 'failed') {
            filtered = filtered.filter(n =>
                n.channel?.error ||
                n.students?.failed > 0 ||
                n.teacher?.error
            );
        }

        if (filtered.length === 0) {
            this.renderEmpty('Bu kun uchun xabarlar yo\'q');
            return;
        }

        // ⭐ Sana bo'yicha guruhlash
        listEl.innerHTML = filtered.map(notif => this.renderItem(notif)).join('');

        // ⭐ Event delegation
        listEl.querySelectorAll('[data-action="resend"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.resendNotification(btn.dataset.id);
            });
        });

        listEl.querySelectorAll('[data-action="delete"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteNotification(btn.dataset.id);
            });
        });

        listEl.querySelectorAll('[data-action="details"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.showDetails(btn.dataset.id);
            });
        });
    },

    // ═══════════════════════════════════════════════════════
    // ITEM RENDER
    // ═══════════════════════════════════════════════════════
    renderItem(notif) {
        const isStart = notif.type === 'start';
        const isEnd = notif.type === 'end';

        // ⭐ Holat aniqlash
        let status = 'sent';
        let statusLabel = 'Yuborilgan';
        let statusColor = '#34c759';

        if (notif.channel?.error || notif.teacher?.error || (notif.students?.failed > 0)) {
            status = 'failed';
            statusLabel = 'Qismiy xatolik';
            statusColor = '#ff9500';
        }

        if (!notif.notified) {
            status = 'pending';
            statusLabel = 'Kutilmoqda';
            statusColor = '#007aff';
        }

        const typeIcon = isStart ? '🔔' : '✅';
        const typeLabel = isStart ? 'Dars boshlanish' : 'Dars tugash';

        const timeFormatted = notif.notifiedAt
            ? new Date(notif.notifiedAt).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })
            : notif.lessonStartTime || '—';

        // ⭐ Statistika
        const studentsSent = notif.students?.sent || 0;
        const studentsFailed = notif.students?.failed || 0;
        const studentsSkipped = notif.students?.skipped || 0;
        const totalStudents = studentsSent + studentsFailed + studentsSkipped;

        const channelSent = notif.channel?.sent ? '✅' : '❌';
        const teacherSent = notif.teacher?.sent ? '✅' : '❌';

        return `
            <div class="lesson-notif-item ${status}" data-id="${notif._id}">
                <div class="lesson-notif-item-left">
                    <div class="lesson-notif-icon ${isStart ? 'start' : 'end'}">
                        <span>${typeIcon}</span>
                    </div>
                    <div class="lesson-notif-info">
                        <div class="lesson-notif-type">
                            ${typeLabel}
                            <span class="lesson-notif-time">
                                <i class="fas fa-clock"></i> ${notif.lessonStartTime || ''} — ${notif.lessonEndTime || ''}
                            </span>
                        </div>
                        <div class="lesson-notif-meta">
                            <span><i class="fas fa-users-cog"></i> Guruh: <strong>${this.escapeHtml(notif.groupName || '—')}</strong></span>
                            ${notif.subject ? `<span><i class="fas fa-book"></i> ${this.escapeHtml(notif.subject)}</span>` : ''}
                        </div>
                        <div class="lesson-notif-stats">
                            <span class="notif-stat">
                                <i class="fas fa-satellite-dish"></i> Kanal: ${channelSent}
                            </span>
                            <span class="notif-stat">
                                <i class="fas fa-user-graduate"></i> O'quvchi: ${studentsSent}/${totalStudents}
                            </span>
                            <span class="notif-stat">
                                <i class="fas fa-chalkboard-teacher"></i> O'qituvchi: ${teacherSent}
                            </span>
                            ${studentsFailed > 0 ? `
                                <span class="notif-stat failed">
                                    <i class="fas fa-exclamation-circle"></i> Xato: ${studentsFailed}
                                </span>
                            ` : ''}
                        </div>
                    </div>
                </div>

                <div class="lesson-notif-item-right">
                    <span class="lesson-notif-badge" style="background: ${statusColor}20; color: ${statusColor};">
                        ${statusLabel}
                    </span>
                    <span class="lesson-notif-time-text">
                        <i class="fas fa-clock"></i> ${timeFormatted}
                    </span>

                    <div class="lesson-notif-actions">
                        <button class="notif-action-btn resend" data-action="resend" data-id="${notif._id}" title="Qayta yuborish">
                            <i class="fas fa-redo"></i>
                        </button>
                        <button class="notif-action-btn details" data-action="details" data-id="${notif._id}" title="Batafsil">
                            <i class="fas fa-info-circle"></i>
                        </button>
                        <button class="notif-action-btn delete" data-action="delete" data-id="${notif._id}" title="O'chirish">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    // ═══════════════════════════════════════════════════════
    // EMPTY STATE
    // ═══════════════════════════════════════════════════════
    renderEmpty(message) {
        const listEl = document.getElementById('lessonNotifList');
        if (!listEl) return;

        listEl.innerHTML = `
            <div class="lesson-notif-empty">
                <i class="fas fa-bell-slash"></i>
                <p>${message}</p>
                <small>Dars vaqtlari kelganda xabarlar avtomatik yuboriladi.</small>
            </div>
        `;
    },

    // ═══════════════════════════════════════════════════════
    // COUNT YANGILASH
    // ═══════════════════════════════════════════════════════
    updateCount() {
        const countEl = document.getElementById('lessonNotifCount');
        if (countEl) {
            countEl.textContent = this.notifications.length;
        }
    },

    // ═══════════════════════════════════════════════════════
    // QAYTA YUBORISH
    // ═══════════════════════════════════════════════════════
    async resendNotification(id) {
        const notif = this.notifications.find(n => n._id === id);
        if (!notif) return;

        if (!confirm(
            `"${notif.groupName}" guruhiga "${notif.type === 'start' ? 'dars boshlanish' : 'dars tugash'}" xabarini qayta yuborishni tasdiqlaysizmi?\n\n` +
            `Bu amal eski xabarni o'chirmaydi.`
        )) return;

        try {
            const token = Auth.getToken();
            const response = await fetch(`${API.baseURL}/api/lesson-notifications/${id}/resend`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();

            if (data.success) {
                this.showToast('✅ Xabar qayta yuborildi!', 'success');
                await this.loadData();
            } else {
                this.showToast(data.message || 'Xatolik!', 'error');
            }
        } catch (error) {
            console.error('❌ Resend xatosi:', error);
            this.showToast('Tarmoq xatosi!', 'error');
        }
    },

    // ═══════════════════════════════════════════════════════
    // O'CHIRISH
    // ═══════════════════════════════════════════════════════
    async deleteNotification(id) {
        const notif = this.notifications.find(n => n._id === id);
        if (!notif) return;

        if (!confirm(
            `Dars xabarini o'chirishni tasdiqlaysizmi?\n\n` +
            `📚 Guruh: ${notif.groupName}\n` +
            `⏰ Vaqt: ${notif.lessonStartTime} - ${notif.lessonEndTime}\n\n` +
            `⚠️ Telegram kanaldagi va o'quvchilardagi xabarlar ham o'chiriladi.`
        )) return;

        try {
            const token = Auth.getToken();
            const response = await fetch(`${API.baseURL}/api/lesson-notifications/${id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();

            if (data.success) {
                let msg = '✅ Xabar o\'chirildi!';
                if (data.details) {
                    const details = [];
                    if (data.details.channelDeleted) details.push('Kanal');
                    if (data.details.studentsDeleted > 0) details.push(`${data.details.studentsDeleted} o'quvchi`);
                    if (data.details.teacherDeleted) details.push('O\'qituvchi');
                    if (details.length > 0) msg += '\n' + details.join(', ') + ' o\'chirildi.';
                }
                this.showToast(msg, 'success');
                await this.loadData();
            } else {
                this.showToast(data.message || 'Xatolik!', 'error');
            }
        } catch (error) {
            console.error('❌ Delete xatosi:', error);
            this.showToast('Tarmoq xatosi!', 'error');
        }
    },

    // ═══════════════════════════════════════════════════════
    // BATAFSIL KO'RSATISH
    // ═══════════════════════════════════════════════════════
    showDetails(id) {
        const notif = this.notifications.find(n => n._id === id);
        if (!notif) return;

        // ⭐ Modal yaratish
        const oldModal = document.getElementById('lessonNotifDetailModal');
        if (oldModal) oldModal.remove();

        const modal = document.createElement('div');
        modal.id = 'lessonNotifDetailModal';
        modal.className = 'modal-overlay active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 560px;">
                <div class="modal-header">
                    <h3><i class="fas fa-info-circle"></i> Xabar tafsiloti</h3>
                    <button class="modal-close" type="button" onclick="this.closest('.modal-overlay').remove()">×</button>
                </div>

                <div style="padding: 4px 0 16px;">
                    <div class="detail-row">
                        <span class="detail-label">Tur:</span>
                        <span class="detail-value">
                            ${notif.type === 'start' ? '🔔 Dars boshlanish' : '✅ Dars tugash'}
                        </span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Guruh:</span>
                        <span class="detail-value">${this.escapeHtml(notif.groupName)}</span>
                    </div>
                    ${notif.subject ? `
                        <div class="detail-row">
                            <span class="detail-label">Fan:</span>
                            <span class="detail-value">${this.escapeHtml(notif.subject)}</span>
                        </div>
                    ` : ''}
                    <div class="detail-row">
                        <span class="detail-label">Vaqt:</span>
                        <span class="detail-value">${notif.lessonStartTime} — ${notif.lessonEndTime}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Sana:</span>
                        <span class="detail-value">${notif.date || '—'}</span>
                    </div>
                </div>

                <div style="background: var(--bg-hover); border-radius: 10px; padding: 14px 16px; margin-bottom: 14px;">
                    <div class="detail-row">
                        <span class="detail-label">📢 Kanal:</span>
                        <span class="detail-value">${notif.channel?.sent ? '✅ Yuborildi' : '❌ Yuborilmadi'}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">👥 O'quvchilar:</span>
                        <span class="detail-value">
                            ✅ ${notif.students?.sent || 0}
                            ${notif.students?.failed ? ` ❌ ${notif.students.failed}` : ''}
                            ${notif.students?.skipped ? ` ⏭️ ${notif.students.skipped}` : ''}
                        </span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">👨‍🏫 O'qituvchi:</span>
                        <span class="detail-value">${notif.teacher?.sent ? '✅ Yuborildi' : '❌ Yuborilmadi'}</span>
                    </div>
                </div>

                ${(notif.students?.details && notif.students.details.length > 0) ? `
                    <div style="margin-bottom: 14px;">
                        <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-muted); margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px;">
                            O'quvchilar tafsiloti
                        </div>
                        <div style="max-height: 200px; overflow-y: auto; background: var(--bg-hover); border-radius: 10px; padding: 10px 12px;">
                            ${notif.students.details.map(d => `
                                <div style="padding: 6px 0; border-bottom: 1px solid var(--border-color); font-size: 0.82rem;">
                                    <strong>${this.escapeHtml(d.studentName || '—')}</strong>
                                    <span style="color: ${d.status === 'sent' ? '#34c759' : d.status === 'failed' ? '#ff3b30' : '#8e8e93'}; margin-left: 8px;">
                                        ${d.status === 'sent' ? '✅ Yuborildi' : d.status === 'failed' ? '❌ ' + (d.error || 'Xato') : '⏭️ ' + (d.reason || 'O\'tkazildi')}
                                    </span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}

                <div class="modal-footer">
                    <button class="btn-secondary" type="button" onclick="this.closest('.modal-overlay').remove()">Yopish</button>
                    <button class="btn-primary" type="button" onclick="LessonNotifications.resendNotification('${notif._id}'); this.closest('.modal-overlay').remove();">
                        <i class="fas fa-redo"></i> Qayta yuborish
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });

        document.addEventListener('keydown', function escHandler(e) {
            if (e.key === 'Escape') {
                modal.remove();
                document.removeEventListener('keydown', escHandler);
            }
        });
    },

    // ═══════════════════════════════════════════════════════
    // TOAST
    // ═══════════════════════════════════════════════════════
    showToast(msg, type = 'error') {
        document.querySelectorAll('.lesson-notif-toast').forEach(t => t.remove());

        const colors = {
            error: { bg: '#fef2f2', border: '#fecaca', color: '#dc2626', icon: 'fa-exclamation-circle' },
            success: { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46', icon: 'fa-check-circle' },
            info: { bg: '#eff6ff', border: '#bfdbfe', color: '#1e40af', icon: 'fa-info-circle' }
        };
        const c = colors[type] || colors.error;

        const div = document.createElement('div');
        div.className = 'lesson-notif-toast';
        div.style.cssText = `
            position: fixed; top: 20px; right: 20px; z-index: 999999;
            padding: 14px 18px; background: ${c.bg};
            border: 1px solid ${c.border}; border-radius: 10px;
            color: ${c.color}; max-width: 400px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.12);
            display: flex; align-items: center; gap: 10px;
            font-size: 0.85rem; font-family: 'Inter', sans-serif;
            white-space: pre-line;
            animation: toastSlideIn 0.3s ease;
        `;
        div.innerHTML = `
            <i class="fas ${c.icon}"></i>
            <span style="flex:1;word-break:break-word;">${this.escapeHtml(msg)}</span>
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
    },

    // ═══════════════════════════════════════════════════════
    // ESCAPE HTML
    // ═══════════════════════════════════════════════════════
    escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    },

    // ═══════════════════════════════════════════════════════
    // DESTROY
    // ═══════════════════════════════════════════════════════
    destroy() {
        if (this._refreshInterval) {
            clearInterval(this._refreshInterval);
            this._refreshInterval = null;
        }
    }
};

// ═══════════════════════════════════════════════════════════
// GLOBAL EXPORT
// ═══════════════════════════════════════════════════════════
window.LessonNotifications = LessonNotifications;

console.log('✅ lesson-notifications.js yuklandi (Frontend)');
