// ============================================================
// ALL - BARCHA MA'LUMOTLAR (TO'LIQ TUZATILGAN v2)
// ⭐ Muzlatilganlarni belgilash bloklandi
// ============================================================

let allTeachers = [];
let allStudents = [];
let allPayments = [];
let todayDate = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; })();


// ═══════════════════════════════════════════════════════════
// ⭐ SKELETON (spinner o'rniga; all.html dagi boshlang'ich markup bilan bir xil)
// ═══════════════════════════════════════════════════════════
function allSkeletonCards(type, count = 6) {
    let html = '';
    for (let i = 0; i < count; i++) {
        const right = type === 'teacher'
            ? `<div class="skeleton-box" style="width:92px; height:22px; border-radius:20px;"></div>
               <div style="display:flex; gap:4px;">
                   <div class="skeleton-box" style="width:40px; height:28px;"></div>
                   <div class="skeleton-box" style="width:40px; height:28px;"></div>
                   <div class="skeleton-box" style="width:40px; height:28px;"></div>
               </div>`
            : `<div class="skeleton-box" style="width:92px; height:22px; border-radius:20px;"></div>
               <div class="skeleton-box" style="width:120px; height:11px;"></div>`;
        html += `
            <div class="all-attendance-card all-skeleton-card" aria-hidden="true">
                <div class="info">
                    <div class="skeleton-box" style="width:140px; max-width:100%; height:14px; margin-bottom:5px;"></div>
                    <div class="skeleton-box" style="width:90px; height:11px;"></div>
                </div>
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">${right}</div>
            </div>`;
    }
    return html;
}

function showAllSkeleton() {
    ['allTeachers', 'allStudents', 'allGroups', 'allPayments'].forEach(id => {
        const el = document.getElementById(id);
        if (el && !el.querySelector('.skeleton-box')) {
            el.innerHTML = '<div class="skeleton-box" style="width:64px; height:38px;"></div>';
        }
    });
    const teachers = document.getElementById('teachersAttendanceList');
    const students = document.getElementById('studentsAttendanceList');
    if (teachers && !teachers.querySelector('.all-skeleton-card')) {
        teachers.classList.add('all-skeleton-grid');
        teachers.innerHTML = allSkeletonCards('teacher');
    }
    if (students && !students.querySelector('.all-skeleton-card')) {
        students.classList.add('all-skeleton-grid');
        students.innerHTML = allSkeletonCards('student');
    }
}

function hideAllSkeleton() {
    ['allTeachers', 'allStudents', 'allGroups', 'allPayments'].forEach(id => {
        const el = document.getElementById(id);
        if (el && el.querySelector('.skeleton-box')) el.textContent = '0';
    });
    ['teachersAttendanceList', 'studentsAttendanceList'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.remove('all-skeleton-grid');
        if (el.querySelector('.all-skeleton-card')) {
            el.innerHTML = `
                <div class="text-muted" style="grid-column:1/-1;text-align:center;padding:30px 0;">
                    <i class="fas fa-info-circle" style="font-size:2rem;display:block;margin-bottom:10px;opacity:0.3;"></i>
                    Ma'lumot yo'q
                </div>`;
        }
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 All sahifasi yuklanmoqda...');
    
    const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    const user = Auth.getUser();
    if (user) {
        document.getElementById('userName').textContent = user.fullName || 'Admin';
        document.getElementById('userInitial').textContent = Auth.getUserInitial();
    }

    const today = new Date();
    const dateEl = document.getElementById('todayDate');
    if (dateEl) {
        const months = ['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
        dateEl.textContent = ` - ${today.getDate()}-${months[today.getMonth()]}, ${today.getFullYear()}`;
    }

    showAllSkeleton();
    await loadAllData();
    hideAllSkeleton();
    setupListeners();
});

async function loadAllData() {
    try {
        console.log('📊 Barcha ma\'lumotlar yuklanmoqda...');
        
        const [stats, teachers, students] = await Promise.all([
            API.getDashboardStats(),
            API.getTeachers(),
            API.getStudents()
        ]);
        if (stats.success) {
            const data = stats.data;
            document.getElementById('allTeachers').textContent = data.teacherCount || 0;
            document.getElementById('allStudents').textContent = data.studentCount || 0;
            document.getElementById('allPayments').textContent = data.paymentCount || 0;
            const gEl = document.getElementById('allGroups'); if (gEl) gEl.textContent = data.groupCount || 0;
        }

        const attendanceJobs = [];
        if (teachers.success) {
            allTeachers = teachers.data || [];
            attendanceJobs.push(loadTeacherAttendance(allTeachers));
        } else {
            renderTeacherAttendance([]);
        }

        if (students.success) {
            allStudents = students.data || [];
            attendanceJobs.push(loadStudentAttendance(allStudents));
        } else {
            renderStudentAttendance([]);
        }
        await Promise.all(attendanceJobs);

        I18N.updateUI();
        
    } catch (error) {
        console.error('❌ Ma\'lumotlarni yuklash xatosi:', error);
        showError(I18N.t('network_error'));
    }
}

async function loadTeacherAttendance(teachers) {
    await Promise.all(teachers.map(async (teacher) => {
        try {
            const att = await API.getAttendances({ 
                studentId: teacher._id, 
                date: todayDate,
                type: 'teacher'
            });
            if (att.success && att.data && att.data.length > 0) {
                teacher.attendanceStatus = att.data[0].attendance;
                teacher.attendanceId = att.data[0]._id;
                teacher.attendanceReason = att.data[0].reason || '';
            } else {
                teacher.attendanceStatus = 'not_marked';
                teacher.attendanceReason = '';
            }
        } catch (e) {
            teacher.attendanceStatus = 'not_marked';
            teacher.attendanceReason = '';
        }
    }));
    renderTeacherAttendance(teachers);
}

async function loadStudentAttendance(students) {
    await Promise.all(students.map(async (student) => {
        try {
            const att = await API.getAttendances({ 
                studentId: student._id, 
                date: todayDate,
                type: 'student'
            });
            if (att.success && att.data && att.data.length > 0) {
                student.attendanceStatus = att.data[0].attendance;
                student.attendanceId = att.data[0]._id;
                student.attendanceReason = att.data[0].reason || '';
                if (student.teacherId) {
                    const teacher = await API.getTeacher(student.teacherId);
                    if (teacher.success) {
                        student.teacherName = teacher.data.fullName;
                    }
                }
            } else {
                student.attendanceStatus = 'not_marked';
                student.attendanceReason = '';
            }
        } catch (e) {
            student.attendanceStatus = 'not_marked';
            student.attendanceReason = '';
        }
    }));
    renderStudentAttendance(students);
}

function renderTeacherAttendance(teachers) {
    const container = document.getElementById('teachersAttendanceList');
    if (!container) return;
    
    if (!teachers || !Array.isArray(teachers) || teachers.length === 0) {
        container.innerHTML = `
            <div class="text-muted" style="grid-column:1/-1;text-align:center;padding:30px 0;" data-i18n="no_data">
                <i class="fas fa-info-circle" style="font-size:2rem;display:block;margin-bottom:10px;opacity:0.3;"></i>
                Ma'lumot yo'q
            </div>
        `;
        I18N.updateUI();
        return;
    }

    const cards = teachers.map(teacher => {
        const status = teacher.attendanceStatus || 'not_marked';
        const statusMap = {
            'present': '✅ Keldi',
            'absent_reason': '⚠️ Sababli',
            'absent': '❌ Kelmadi',
            'not_marked': '⚪ Belgilanmagan'
        };
        const statusClass = {
            'present': 'present',
            'absent_reason': 'absent-reason',
            'absent': 'absent',
            'not_marked': 'not-marked'
        };

        const showReason = status === 'absent_reason';
        
        // ⭐ ASOSIY TUZATISH: Muzlatilganlarni tekshirish
        const isFrozen = teacher.status === 'frozen' || teacher.status === 'inactive';
        const disabledAttr = isFrozen ? 'disabled' : '';
        const disabledStyle = isFrozen ? 'opacity: 0.4; cursor: not-allowed;' : '';

        return `
            <div class="all-attendance-card" data-id="${teacher._id}" data-type="teacher" style="${isFrozen ? 'background: rgba(255,59,48,0.03);' : ''}">
                <div class="info">
                    <div class="name">
                        <i class="fas fa-user-circle"></i> ${teacher.fullName || 'Noma\'lum'}
                        ${isFrozen ? '<i class="fas fa-lock" style="color:#ff3b30;font-size:0.7rem;margin-left:4px;"></i>' : ''}
                    </div>
                    <div class="role">${teacher.subject || 'Fani yo\'q'}</div>
                    ${teacher.attendanceReason ? `<div class="reason" style="font-size:0.7rem;color:var(--text-muted);margin-top:2px;"><i class="fas fa-comment"></i> ${teacher.attendanceReason}</div>` : ''}
                </div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <span class="status-badge ${statusClass[status]}">${statusMap[status]}</span>
                        <div class="attendance-btn-group">
                            <button class="btn-attendance ${status === 'present' ? 'active-present' : ''}" 
                                    onclick="markTeacherAttendance('${teacher._id}', 'present', this)" title="Keldi" ${disabledAttr} style="${disabledStyle}">✅</button>
                            <button class="btn-attendance ${status === 'absent_reason' ? 'active-absent-reason' : ''}" 
                                    onclick="markTeacherAttendance('${teacher._id}', 'absent_reason', this)" title="Sababli" ${disabledAttr} style="${disabledStyle}">⚠️</button>
                            <button class="btn-attendance ${status === 'absent' ? 'active-absent' : ''}" 
                                    onclick="markTeacherAttendance('${teacher._id}', 'absent', this)" title="Kelmadi" ${disabledAttr} style="${disabledStyle}">❌</button>
                        </div>
                    </div>
                    <!-- ⭐ REASON CONTAINER -->
                    <div class="reason-container" style="display:${showReason && !isFrozen ? 'flex' : 'none'};align-items:center;gap:6px;flex-wrap:wrap;">
                        <input type="text" class="reason-input" placeholder="Sabab yozing..."
                               data-id="${teacher._id}" value="${teacher.attendanceReason || ''}"
                               style="padding:6px 10px;border:1px solid var(--border-color);border-radius:6px;font-size:0.75rem;flex:1;min-width:150px;background:var(--bg-input);color:var(--text-primary);outline:none;" />
                        <button class="btn-save-reason" data-id="${teacher._id}"
                                style="padding:6px 12px;background:var(--color-purple);color:#fff;border:none;border-radius:6px;font-size:0.7rem;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:4px;">
                            <i class="fas fa-save"></i> Saqlash
                        </button>
                    </div>
                </div>
            </div>
        `;
    });

    container.innerHTML = cards.join('');
    
    container.querySelectorAll('.btn-save-reason').forEach(btn => {
        btn.addEventListener('click', handleReasonSave);
    });
    
    container.querySelectorAll('.reason-input').forEach(input => {
        input.addEventListener('keydown', handleReasonKeydown);
    });
    
    I18N.updateUI();
}

function renderStudentAttendance(students) {
    const container = document.getElementById('studentsAttendanceList');
    if (!container) return;
    
    if (!students || !Array.isArray(students) || students.length === 0) {
        container.innerHTML = `
            <div class="text-muted" style="grid-column:1/-1;text-align:center;padding:30px 0;" data-i18n="no_data">
                <i class="fas fa-info-circle" style="font-size:2rem;display:block;margin-bottom:10px;opacity:0.3;"></i>
                Ma'lumot yo'q
            </div>
        `;
        I18N.updateUI();
        return;
    }

    const cards = students.map(student => {
        const status = student.attendanceStatus || 'not_marked';
        const statusMap = {
            'present': '✅ Keldi',
            'absent_reason': '⚠️ Sababli',
            'absent': '❌ Kelmadi',
            'not_marked': '⚪ Belgilanmagan'
        };
        const statusClass = {
            'present': 'present',
            'absent_reason': 'absent-reason',
            'absent': 'absent',
            'not_marked': 'not-marked'
        };
        
        const isFrozen = student.status === 'frozen' || student.status === 'inactive';

        return `
            <div class="all-attendance-card" data-id="${student._id}" data-type="student" style="${isFrozen ? 'opacity: 0.7;' : ''}">
                <div class="info">
                    <div class="name"><i class="fas fa-user-circle"></i> ${student.fullName || 'Noma\'lum'}</div>
                    <div class="role">${student.teacherName || 'O\'qituvchi yo\'q'}</div>
                    ${student.attendanceReason ? `<div class="reason" style="font-size:0.7rem;color:var(--text-muted);margin-top:2px;"><i class="fas fa-comment"></i> ${student.attendanceReason}</div>` : ''}
                </div>
                <div>
                    <span class="status-badge ${statusClass[status]}">${statusMap[status]}</span>
                    <span style="font-size:0.65rem;color:var(--text-muted);margin-left:8px;">
                        <i class="fas fa-lock"></i> Faqat o'qituvchi belgilaydi
                    </span>
                </div>
            </div>
        `;
    });

    container.innerHTML = cards.join('');
    I18N.updateUI();
}

// ⭐ ASOSIY TUZATISH: JS ichida tekshiruv
async function markTeacherAttendance(id, status, button) {
    const card = button.closest('.all-attendance-card');
    if (!card) return;

    const teacher = allTeachers.find(t => String(t._id) === String(id));
    if (teacher && (teacher.status === 'frozen' || teacher.status === 'inactive')) {
        showError('Muzlatilgan yoki faol emas o\'qituvchi uchun davomat belgilash mumkin emas!');
        return;
    }

    if (status === 'absent_reason') {
        const btns = card.querySelectorAll('.btn-attendance');
        btns.forEach(btn => {
            btn.className = 'btn-attendance';
            if (btn.title === 'Sababli') btn.classList.add('active-absent-reason');
        });

        const badge = card.querySelector('.status-badge');
        if (badge) {
            badge.className = 'status-badge absent-reason';
            badge.textContent = '⚠️ Sababli';
        }

        const reasonContainer = card.querySelector('.reason-container');
        if (reasonContainer) {
            reasonContainer.style.display = 'flex';
            const input = reasonContainer.querySelector('.reason-input');
            if (input) {
                input.value = '';
                input.focus();
            }
        }
        return;
    }

    button.disabled = true;
    button.style.opacity = '0.6';

    try {
        const data = await API.createAttendance({
            studentId: id,
            date: todayDate,
            attendance: status,
            type: 'teacher',
            reason: ''
        });

        if (data.success) {
            const badge = card.querySelector('.status-badge');
            if (badge) {
                const statusMap = {
                    'present': '✅ Keldi',
                    'absent': '❌ Kelmadi'
                };
                const statusClass = {
                    'present': 'present',
                    'absent': 'absent'
                };
                badge.className = `status-badge ${statusClass[status]}`;
                badge.textContent = statusMap[status];
            }

            const btns = card.querySelectorAll('.btn-attendance');
            btns.forEach(btn => {
                btn.className = 'btn-attendance';
                btn.disabled = false;
                btn.style.opacity = '1';
                if (btn.title === 'Keldi' && status === 'present') btn.classList.add('active-present');
                if (btn.title === 'Kelmadi' && status === 'absent') btn.classList.add('active-absent');
            });

            const reasonContainer = card.querySelector('.reason-container');
            if (reasonContainer) {
                reasonContainer.style.display = 'none';
                const input = reasonContainer.querySelector('.reason-input');
                if (input) input.value = '';
            }

            const reasonDiv = card.querySelector('.reason');
            if (reasonDiv) reasonDiv.innerHTML = '';

            showSuccess('Davomat saqlandi!');
        } else {
            showError(data.message || 'Xatolik yuz berdi!');
            button.disabled = false;
            button.style.opacity = '1';
        }
    } catch (error) {
        console.error('❌ Davomat saqlash xatosi:', error);
        showError(I18N.t('network_error'));
        button.disabled = false;
        button.style.opacity = '1';
    }
}

async function handleReasonSave(e) {
    const btn = e.currentTarget;
    const id = btn.dataset.id;
    const card = btn.closest('.all-attendance-card');
    const input = card.querySelector('.reason-input');
    const reason = input ? input.value.trim() : '';

    if (!reason) {
        showError('Iltimos, sababni yozing!');
        if (input) {
            input.focus();
            input.style.borderColor = '#ff3b30';
            setTimeout(() => {
                input.style.borderColor = 'var(--border-color)';
            }, 2000);
        }
        return;
    }

    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';

    try {
        const data = await API.createAttendance({
            studentId: id,
            date: todayDate,
            attendance: 'absent_reason',
            type: 'teacher',
            reason: reason
        });

        if (data.success) {
            btn.innerHTML = '<i class="fas fa-check"></i> Saqlandi!';
            setTimeout(() => {
                btn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
                btn.disabled = false;
            }, 1500);

            const badge = card.querySelector('.status-badge');
            if (badge) {
                badge.className = 'status-badge absent-reason';
                badge.textContent = '⚠️ Sababli';
            }

            let reasonDiv = card.querySelector('.reason');
            if (!reasonDiv) {
                const infoDiv = card.querySelector('.info');
                reasonDiv = document.createElement('div');
                reasonDiv.className = 'reason';
                reasonDiv.style.cssText = 'font-size:0.7rem;color:var(--text-muted);margin-top:2px;';
                infoDiv.appendChild(reasonDiv);
            }
            reasonDiv.innerHTML = `<i class="fas fa-comment"></i> ${reason}`;

            showSuccess('Sabab muvaffaqiyatli saqlandi!');
        } else {
            showError(data.message || 'Sabab saqlashda xatolik!');
            btn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
            btn.disabled = false;
        }
    } catch (error) {
        console.error('❌ Sabab saqlash xatosi:', error);
        showError('Tarmoq xatosi!');
        btn.innerHTML = '<i class="fas fa-save"></i> Saqlash';
        btn.disabled = false;
    }
}

function handleReasonKeydown(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        const input = e.currentTarget;
        const card = input.closest('.all-attendance-card');
        const btn = card.querySelector('.btn-save-reason');
        if (btn) btn.click();
    }
}

function setupListeners() {
    document.getElementById('logoutBtn').addEventListener('click', () => Auth.logout());
}

function showError(msg) {
    console.error('⚠️ Xatolik:', msg);
    
    const div = document.createElement('div');
    div.style.cssText = `
        position: fixed; top: 20px; right: 20px; z-index: 9999;
        padding: 14px 18px; background: #fef2f2;
        border: 1px solid #fecaca; border-radius: 10px;
        color: #dc2626; max-width: 400px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.1);
        display: flex; align-items: center; gap: 10px;
        font-size: 0.85rem;
    `;
    div.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${msg}</span>
        <button onclick="this.parentElement.remove()" style="margin-left: auto; background: none; border: none; color: #dc2626; cursor: pointer; font-size: 1.1rem;">×</button>
    `;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 5000);
}

function showSuccess(msg) {
    console.log('✅ Muvaffaqiyat:', msg);
    
    const div = document.createElement('div');
    div.style.cssText = `
        position: fixed; top: 20px; right: 20px; z-index: 9999;
        padding: 14px 18px; background: #ecfdf5;
        border: 1px solid #a7f3d0; border-radius: 10px;
        color: #065f46; max-width: 400px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.1);
        display: flex; align-items: center; gap: 10px;
        font-size: 0.85rem;
    `;
    div.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${msg}</span>
        <button onclick="this.parentElement.remove()" style="margin-left: auto; background: none; border: none; color: #065f46; cursor: pointer; font-size: 1.1rem;">×</button>
    `;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

console.log('✅ all.js yuklandi (v2)');
