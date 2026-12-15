// ============================================================
// SUBJECTS - FANLAR (Skeleton Loading, Theme va Grid tuzatilgan)
// ============================================================

let subjectsData = [];

function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ═══════════════════════════════════════════════════════════
// ⭐ SKELETON LOADING FUNKSIYALARI
// ═══════════════════════════════════════════════════════════
function injectSubjectsSkeletonStyles() {
    if (document.getElementById('subjectsSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'subjectsSkeletonStyles';
    style.textContent = `
        .skeleton-box {
            background: var(--bg-hover, #2c2c2e);
            border-radius: 8px;
            position: relative;
            overflow: hidden;
        }
        .skeleton-box::after {
            content: "";
            position: absolute;
            top: 0; right: 0; bottom: 0; left: 0;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent);
            transform: translateX(-100%);
            animation: shimmerSubjects 1.5s infinite;
        }
        [data-theme="light"] .skeleton-box::after {
            background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent);
        }
        @keyframes shimmerSubjects { 100% { transform: translateX(100%); } }
        @keyframes fadeInSubjectsSkeleton { from { opacity: 0; } to { opacity: 1; } }

        .skeleton-subject-card {
            background: var(--g-card-bg, var(--bg-card));
            border: 1px solid var(--g-card-border, var(--border-color));
            border-radius: 16px;
            padding: 24px 20px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            width: 100%;
            max-width: none;
            min-width: 0;
            min-height: 260px;
            box-sizing: border-box;
            box-shadow: var(--g-card-shadow, 0 2px 8px rgba(0,0,0,0.04));
            animation: fadeInSubjectsSkeleton 0.3s ease;
        }
    `;
    document.head.appendChild(style);
}

function showSubjectsSkeleton() {
    injectSubjectsSkeletonStyles();
    const container = document.getElementById('subjectsGrid') || document.getElementById('subjectsContainer');
    if (!container) return;

    // Ekran kengligiga mos to'liq qator chiqishi uchun ustun soniga tenglashtiramiz
    const count = window.innerWidth <= 1100 && window.innerWidth > 768 ? 4 : 3;

    let skeletonHTML = '';
    for (let i = 0; i < count; i++) {
        skeletonHTML += `
            <div class="skeleton-subject-card">
                <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;">
                        <div class="skeleton-box skeleton-line" style="width: 60%; height: 20px;"></div>
                        <div class="skeleton-box" style="width: 24px; height: 24px; border-radius: 50%; flex-shrink: 0;"></div>
                    </div>
                    <div style="border-top: 1px dashed var(--border-color); padding-top: 16px;">
                        <div class="skeleton-box skeleton-line" style="width: 45%; height: 14px; margin-bottom: 12px;"></div>
                        <div class="skeleton-box skeleton-line" style="width: 55%; height: 14px;"></div>
                    </div>
                </div>
                <div style="display:flex;gap:8px;margin-top:20px;">
                    <div class="skeleton-box" style="flex:1; height: 36px; border-radius: 8px;"></div>
                    <div class="skeleton-box" style="flex:1; height: 36px; border-radius: 8px;"></div>
                </div>
            </div>
        `;
    }
    container.innerHTML = skeletonHTML;
}

// ═══════════════════════════════════════════════════════════
// ⭐ GLASSMORPHISM TOAST
// ═══════════════════════════════════════════════════════════
function showGlassToast(message) {
    const existing = document.querySelector('.glass-toast');
    if (existing) existing.remove();
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const toast = document.createElement('div');
    toast.className = 'glass-toast';
    toast.style.cssText = `
        position: fixed; top: 85px; left: 50%; transform: translateX(-50%) translateY(-20px);
        z-index: 100000; padding: 12px 24px;
        background: ${isDark ? 'rgba(30, 30, 35, 0.72)' : 'rgba(255, 255, 255, 0.8)'};
        backdrop-filter: blur(16px) saturate(180%); -webkit-backdrop-filter: blur(16px) saturate(180%);
        border: 1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)'};
        border-radius: 30px; box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.15);
        color: var(--text-primary); font-family: 'Inter', sans-serif; font-size: 0.9rem; font-weight: 600;
        display: flex; align-items: center; gap: 10px; opacity: 0;
        transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    `;
    toast.innerHTML = `<i class="fas fa-check-circle" style="color: #34c759; font-size: 1.2rem;"></i><span>${escapeHtml(message)}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '1'; toast.style.transform = 'translateX(-50%) translateY(0)'; }, 50);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(-50%) translateY(-20px)'; setTimeout(() => toast.remove(), 400); }, 3000);
}

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    if (!token) { window.location.href = 'index.html'; return; }

    const user = Auth.getUser();
    if (user) {
        const userNameEl = document.getElementById('userName');
        const userInitialEl = document.getElementById('userInitial');
        if (userNameEl) userNameEl.textContent = user.fullName || 'Admin';
        if (userInitialEl) userInitialEl.textContent = Auth.getUserInitial();
    }

    await loadData();
    setupListeners();
    setupKeyboardShortcuts();
});

async function loadData(options = {}) {
    const { suppressError = false } = options;
    const _seq = (loadData._seq = (loadData._seq || 0) + 1);
    try {
        if (!subjectsData || subjectsData.length === 0) showSubjectsSkeleton();
        const subjectsRes = await API.getSubjects();
        if (_seq !== loadData._seq) return;

        if (subjectsRes && subjectsRes.success) {
            subjectsData = subjectsRes.data || [];
            renderSubjects(subjectsData);
        } else {
            renderSubjects([]);
        }

        setTimeout(() => { showGlassToast('Fanlar yuklandi'); }, 300);

    } catch (error) {
        console.error('❌ Ma\'lumotlarni yuklash xatosi:', error);
        if (!suppressError) {
            showError('Tarmoq xatosi yuz berdi!');
            renderSubjects([]);
        }
        if (suppressError) throw error;
    }
}

function renderSubjects(subjects) {
    const container = document.getElementById('subjectsGrid') || document.getElementById('subjectsContainer');
    if (!container) return;

    if (!subjects || subjects.length === 0) {
        container.innerHTML = `
            <div class="subjects-empty-state text-center text-muted">
                <i class="fas fa-book" style="font-size:3rem;display:block;margin-bottom:16px;opacity:0.3;"></i>
                <p>Hozircha fanlar mavjud emas</p>
                <button class="btn-primary" style="width:auto;margin-top:16px;padding:10px 20px;font-size:0.85rem;display:inline-flex;align-items:center;gap:8px;" onclick="showAddSubjectModal()">
                    <i class="fas fa-plus"></i> Yangi fan qo'shish
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = subjects.map(subject => {
        const subjectId = escapeHtml(subject._id || subject.id || '');
        const safeName = escapeHtml(subject.name || 'Noma\'lum fan');
        const formattedPrice = subject.price ? Number(subject.price).toLocaleString('uz-UZ') + " so'm" : "0 so'm";

        const statusIcon = (subject.status || 'active') === 'active'
            ? `<i class="fas fa-check-circle" style="color:#34c759; font-size:1.4rem; flex-shrink:0; filter: drop-shadow(0 2px 4px rgba(52,199,89,0.3));" title="Faol"></i>`
            : `<i class="fas fa-times-circle" style="color:#ff3b30; font-size:1.4rem; flex-shrink:0;" title="Faol emas"></i>`;

        return `
            <div class="subject-card">
                <div style="min-width:0;">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                        <div style="min-width:0; flex:1;">
                            <h4 style="font-size:1.1rem;font-weight:700;color:var(--text-primary);margin:0;line-height:1.35;word-break:break-word;">
                                <i class="fas fa-book" style="margin-right:6px;color:var(--text-primary);"></i>
                                ${safeName}
                            </h4>
                        </div>
                        ${statusIcon}
                    </div>

                    <div style="display:flex;flex-direction:column;gap:10px;margin-top:24px;font-size:0.85rem;color:var(--text-secondary);border-top: 1px dashed var(--border-color);padding-top: 16px;">
                        <!-- ⭐ Narx qismi (Skroll bilan) -->
                        <div style="display:flex;align-items:center;gap:8px; min-width: 0;">
                            <i class="fas fa-money-bill" style="color:var(--text-muted);width:16px;text-align:center;flex-shrink:0;"></i>
                            <div class="scrollable-text">${formattedPrice}</div>
                        </div>

                        <!-- ⭐ O'quvchilar soni (Skroll bilan) -->
                        <div style="display:flex;align-items:center;gap:8px; min-width: 0;">
                            <i class="fas fa-users" style="color:var(--text-muted);width:16px;text-align:center;flex-shrink:0;"></i>
                            <div class="scrollable-text"><strong>${subject.studentCount || 0}</strong> o'quvchi</div>
                        </div>
                    </div>
                </div>

                <div style="display:flex;gap:8px;margin-top:20px;">
                    <button class="btn-secondary" style="padding:8px;flex:1;border-radius:8px;font-size:0.8rem;display:flex;justify-content:center;align-items:center;gap:6px;cursor:pointer;" onclick="editSubject('${subjectId}')">
                        <i class="fas fa-edit"></i> Tahrirlash
                    </button>
                    <button class="btn-danger" style="padding:8px;flex:1;border-radius:8px;font-size:0.8rem;display:flex;justify-content:center;align-items:center;gap:6px;cursor:pointer;" onclick="deleteSubject('${subjectId}')">
                        <i class="fas fa-trash"></i> O'chirish
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function showAddSubjectModal() {
    document.querySelectorAll('.modal').forEach(m => m.remove());
    const modal = document.createElement('div');
    modal.className = 'modal show';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-content" style="max-width:500px;">
            <div class="modal-header">
                <h3><i class="fas fa-book"></i> Yangi fan qo'shish</h3>
                <button type="button" class="modal-close" onclick="this.closest('.modal').remove()">×</button>
            </div>
            <form id="addSubjectForm">
                <div class="form-group">
                    <label>Fan nomi <span style="color:#ff3b30">*</span></label>
                    <input type="text" id="subjectName" placeholder="Masalan: Fizika" required style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-input);color:var(--text-primary);margin-top:6px;outline:none;box-sizing:border-box;" />
                </div>
                <div class="form-group" style="margin-top:16px;">
                    <label>Narxi (so'm)</label>
                    <input type="number" id="subjectPrice" placeholder="0" value="0" min="0" style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-input);color:var(--text-primary);margin-top:6px;outline:none;box-sizing:border-box;" />
                </div>
                <div class="modal-footer" style="margin-top:20px;">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()" style="width:auto;padding:8px 20px;font-size:0.8rem;cursor:pointer;">Bekor qilish</button>
                    <button type="submit" id="saveAddSubjectBtn" class="btn-primary" style="width:auto;padding:8px 20px;font-size:0.8rem;cursor:pointer;"><i class="fas fa-save"></i> Saqlash</button>
                </div>
            </form>
        </div>
    `;
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
    });
    document.body.appendChild(modal);
    setTimeout(() => document.getElementById('subjectName')?.focus(), 50);

    document.getElementById('addSubjectForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('subjectName').value.trim();
        const price = Math.max(0, parseInt(document.getElementById('subjectPrice').value, 10) || 0);
        if (!name) return showError('Fan nomini kiritish shart!');

        const saveBtn = document.getElementById('saveAddSubjectBtn');
        const originalHtml = saveBtn ? saveBtn.innerHTML : '';
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';
        }

        try {
            const data = await API.createSubject({ name, teacherId: null, price });
            if (data && data.success) {
                modal.remove();
                showSuccess('Fan muvaffaqiyatli qo\'shildi!');
                await loadData({ suppressError: true });
            } else {
                const errMsg = data?.message || data?.error || 'Xatolik yuz berdi';
                showError(errMsg);
            }
        } catch (error) {
            showError(error.message || 'Tarmoq xatosi!');
        } finally {
            if (saveBtn && document.body.contains(saveBtn)) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = originalHtml;
            }
        }
    });
}

async function editSubject(id) {
    const subject = subjectsData.find(s => String(s._id || s.id) === String(id));
    if (!subject) return showError('Fan topilmadi!');

    document.querySelectorAll('.modal').forEach(m => m.remove());
    const modal = document.createElement('div');
    modal.className = 'modal show';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-content" style="max-width:500px;">
            <div class="modal-header">
                <h3><i class="fas fa-edit"></i> Fanni tahrirlash</h3>
                <button type="button" class="modal-close" onclick="this.closest('.modal').remove()">×</button>
            </div>
            <form id="editSubjectForm">
                <div class="form-group">
                    <label>Fan nomi <span style="color:#ff3b30">*</span></label>
                    <input type="text" id="editSubjectName" value="${escapeHtml(subject.name)}" required style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-input);color:var(--text-primary);margin-top:6px;outline:none;box-sizing:border-box;" />
                </div>
                <div class="form-group" style="margin-top:16px;">
                    <label>Narxi (so'm)</label>
                    <input type="number" id="editSubjectPrice" value="${Number(subject.price) || 0}" min="0" style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-input);color:var(--text-primary);margin-top:6px;outline:none;box-sizing:border-box;" />
                </div>
                <div class="form-group" style="margin-top:16px;">
                    <label>Holati</label>
                    <select id="editSubjectStatus" style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-input);color:var(--text-primary);margin-top:6px;outline:none;box-sizing:border-box;">
                        <option value="active" ${(subject.status || 'active') === 'active' ? 'selected' : ''}>Faol</option>
                        <option value="inactive" ${subject.status === 'inactive' ? 'selected' : ''}>Faol emas</option>
                    </select>
                </div>
                <div class="modal-footer" style="margin-top:20px;">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()" style="width:auto;padding:8px 20px;font-size:0.8rem;cursor:pointer;">Bekor qilish</button>
                    <button type="submit" id="saveEditSubjectBtn" class="btn-primary" style="width:auto;padding:8px 20px;font-size:0.8rem;cursor:pointer;"><i class="fas fa-save"></i> Saqlash</button>
                </div>
            </form>
        </div>
    `;
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
    });
    document.body.appendChild(modal);

    document.getElementById('editSubjectForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('editSubjectName').value.trim();
        const price = Math.max(0, parseInt(document.getElementById('editSubjectPrice').value, 10) || 0);
        const status = document.getElementById('editSubjectStatus').value;
        if (!name) return showError('Fan nomini kiritish shart!');

        const saveBtn = document.getElementById('saveEditSubjectBtn');
        const originalHtml = saveBtn ? saveBtn.innerHTML : '';
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';
        }

        try {
            const data = await API.updateSubject(id, { name, teacherId: null, price, status });
            if (data && data.success) {
                modal.remove();
                showSuccess('Fan muvaffaqiyatli yangilandi!');
                await loadData();
            } else {
                showError(data?.message || data?.error || 'Xatolik yuz berdi');
            }
        } catch (error) {
            showError('Tarmoq xatosi!');
        } finally {
            if (saveBtn && document.body.contains(saveBtn)) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = originalHtml;
            }
        }
    });
}

async function deleteSubject(id) {
    if (!(await appConfirm('Haqiqatan ham bu fanni o\'chirmoqchimisiz?'))) return;
    try {
        const data = await API.deleteSubject(id);
        if (data && data.success) {
            showSuccess('Fan o\'chirildi!');
            await loadData();
        } else {
            showError(data?.message || data?.error || 'Xatolik yuz berdi');
        }
    } catch (error) {
        showError('Tarmoq xatosi!');
    }
}

function filterSubjects() {
    const searchInput = document.getElementById('searchInput') || document.getElementById('searchSubject');
    if (!searchInput) return;
    const search = searchInput.value.toLowerCase().trim();
    let filtered = subjectsData;
    if (search) filtered = filtered.filter(s => (s.name || '').toLowerCase().includes(search));
    renderSubjects(filtered);
}

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        const searchInput = document.getElementById('searchInput') || document.getElementById('searchSubject');
        if (!searchInput) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault(); e.stopPropagation(); searchInput.focus(); searchInput.select(); return;
        }
        if (e.key === 'Escape') {
            const openModal = document.querySelector('.modal.show');
            if (openModal) {
                openModal.remove();
                return;
            }
            if (document.activeElement === searchInput) {
                e.preventDefault(); searchInput.blur();
            }
        }
    }, true);
}

function setupListeners() {
    const searchInput = document.getElementById('searchInput') || document.getElementById('searchSubject');
    if (searchInput) searchInput.addEventListener('input', filterSubjects);
    const addBtn = document.getElementById('addSubjectBtn');
    if (addBtn) addBtn.addEventListener('click', showAddSubjectModal);
}

function showError(msg) {
    const div = document.createElement('div');
    div.style.cssText = `position:fixed;top:20px;right:20px;z-index:99999;padding:14px 18px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;color:#dc2626;max-width:400px;box-shadow:0 10px 40px rgba(0,0,0,0.15);display:flex;align-items:center;gap:10px;font-size:0.85rem;`;
    div.innerHTML = `<i class="fas fa-exclamation-circle"></i><span>${escapeHtml(msg)}</span><button onclick="this.parentElement.remove()" style="margin-left:auto;background:none;border:none;color:#dc2626;cursor:pointer;font-size:1.1rem;">×</button>`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 5000);
}

function showSuccess(msg) {
    const div = document.createElement('div');
    div.style.cssText = `position:fixed;top:20px;right:20px;z-index:99999;padding:14px 18px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;color:#065f46;max-width:400px;box-shadow:0 10px 40px rgba(0,0,0,0.15);display:flex;align-items:center;gap:10px;font-size:0.85rem;`;
    div.innerHTML = `<i class="fas fa-check-circle"></i><span>${escapeHtml(msg)}</span><button onclick="this.parentElement.remove()" style="margin-left:auto;background:none;border:none;color:#065f46;cursor:pointer;font-size:1.1rem;">×</button>`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 5000);
}

console.log('✅ subjects.js yuklandi (Grid, Theme va Skeleton tuzatildi)');
