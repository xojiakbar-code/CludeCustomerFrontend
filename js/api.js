// ============================================================
// API - ADMIN-CUSTOMER (v3.2 - LOGO UPLOAD)
// ⭐ Groups + Bot Registration + Teacher Panel
// ⭐ 2 ta tab davomat (students / staff)
// ⭐ Lock + Unlock + Personal message cleanup
// ⭐ YANGI: Logo upload / delete
// ⭐ YANGI: BrandName support
// ============================================================

function getApiBaseURL() {
    const metaTag = document.querySelector('meta[name="api-base-url"]');
    if (metaTag && metaTag.getAttribute('content')) {
        return metaTag.getAttribute('content').trim().replace(/\/$/, '');
    }
    if (window.__API_BASE_URL__) {
        return window.__API_BASE_URL__.replace(/\/$/, '');
    }
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        return 'http://127.0.0.1:5001';
    }
    return 'https://cloud-api-lb.xojiakbarxasanboyev28.workers.dev';
}

const API = {
    baseURL: getApiBaseURL(),
    TIMEOUT_MS: 30000,
    MAX_RETRIES: 2,
    RETRY_DELAY: 500,
    _cache: {},
    _cacheTime: 60000,

    // ============================================================
    // TOKEN
    // ============================================================
    getToken() {
        return localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    },

    // ⭐ TEACHER PANEL TOKEN (alohida)
    getTeacherToken() {
        return localStorage.getItem('teacherToken') || sessionStorage.getItem('teacherToken');
    },

    getHeaders(isTeacher = false) {
        const token = isTeacher ? this.getTeacherToken() : this.getToken();
        return {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': token ? `Bearer ${token}` : '',
            'X-Client-Version': '3.2.0',
            'X-Client-Platform': 'web'
        };
    },

    // ============================================================
    // ASOSIY REQUEST
    // ============================================================
    async request(endpoint, options = {}, retryCount = 0, useCache = true, isTeacher = false) {
        const cacheKey = `${options.method || 'GET'}:${endpoint}`;

        // ⭐ GET uchun cache
        if (useCache && (!options.method || options.method === 'GET') && !isTeacher) {
            const cached = this._cache[cacheKey];
            if (cached && (Date.now() - cached.time < this._cacheTime)) {
                return cached.data;
            }
        }

        try {
            const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
            const url = endpoint.startsWith('http') ? endpoint : `${this.baseURL}${normalizedEndpoint}`;

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), this.TIMEOUT_MS);

            const response = await fetch(url, {
                ...options,
                mode: 'cors',
                credentials: 'include',
                signal: controller.signal,
                headers: {
                    ...this.getHeaders(isTeacher),
                    ...options.headers
                }
            });

            clearTimeout(timeoutId);

            const contentType = response.headers.get('content-type') || '';
            let data;

            if (contentType.includes('application/json')) {
                data = await response.json();
            } else {
                const text = await response.text();
                try {
                    data = JSON.parse(text);
                } catch (parseError) {
                    data = {
                        success: false,
                        message: `Server JSON emas javob qaytardi: ${response.status}`,
                        status: response.status,
                        rawText: text
                    };
                }
            }

            // ⭐ 401 — logout (teacher panel bo'lmasa)
            if (response.status === 401) {
                if (!isTeacher) {
                    localStorage.removeItem('customerToken');
                    sessionStorage.removeItem('customerToken');

                    const currentPage = window.location.pathname;
                    if (!currentPage.includes('index.html') && currentPage !== '/') {
                        window.location.href = 'index.html';
                    }
                }
                return { ...data, success: false, status: 401, message: data?.message || 'Ruxsat yo\'q!' };
            }

            // ⭐ 403 — bloklangan/obuna tugagan
            if (response.status === 403) {
                return { ...data, success: false, status: 403, message: data?.message || 'Ruxsat yo\'q!' };
            }

            if (!response.ok) {
                return { ...data, success: false, status: response.status, message: data?.message || data?.error };
            }

            // ⭐ Muvaffaqiyatli GET — cache
            if (useCache && (!options.method || options.method === 'GET') && data.success && !isTeacher) {
                this._cache[cacheKey] = { data, time: Date.now() };
            }

            return data;
        } catch (error) {
            if (error.name === 'AbortError') {
                return {
                    success: false,
                    message: 'Server javob bermadi. Iltimos, qayta urinib ko\'ring.',
                    status: 408,
                    timeout: true
                };
            }

            return {
                success: false,
                message: error?.message || 'Tarmoq xatosi!',
                status: 0,
                error
            };
        }
    },

    // ============================================================
    // CACHE
    // ============================================================
    clearCache() {
        this._cache = {};
    },

    clearCacheFor(endpoint) {
        const keys = Object.keys(this._cache);
        keys.forEach(key => {
            if (key.includes(endpoint)) {
                delete this._cache[key];
            }
        });
    },

    // ============================================================
    // HTTP METODLAR
    // ============================================================
    async get(endpoint, params = {}, useCache = true) {
        const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
        const query = new URLSearchParams(params).toString();
        const url = query ? `${normalizedEndpoint}?${query}` : normalizedEndpoint;
        return this.request(url, { method: 'GET' }, 0, useCache);
    },

    async post(endpoint, data = {}) {
        const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
        this.clearCache();
        return this.request(normalizedEndpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        }, 0, false);
    },

    async put(endpoint, data = {}) {
        const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
        this.clearCache();
        return this.request(normalizedEndpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        }, 0, false);
    },

    async patch(endpoint, data = {}) {
        const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
        this.clearCache();
        return this.request(normalizedEndpoint, {
            method: 'PATCH',
            body: JSON.stringify(data)
        }, 0, false);
    },

    async delete(endpoint) {
        const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
        this.clearCache();
        return this.request(normalizedEndpoint, { method: 'DELETE' }, 0, false);
    },

    // ⭐ TEACHER PANEL uchun so'rov
    async teacherRequest(endpoint, options = {}, useCache = false) {
        return this.request(endpoint, options, 0, useCache, true);
    },

    async teacherGet(endpoint, params = {}, useCache = false) {
        const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
        const query = new URLSearchParams(params).toString();
        const url = query ? `${normalizedEndpoint}?${query}` : normalizedEndpoint;
        return this.teacherRequest(url, { method: 'GET' }, useCache);
    },

    async teacherPost(endpoint, data = {}) {
        const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
        return this.teacherRequest(normalizedEndpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        }, false);
    },

    // ============================================================
    // AVATAR UPLOAD (FormData)
    // ============================================================
    async uploadAvatar(entity, id, file) {
        const endpointMap = {
            'teacher': `/api/teachers/${id}/avatar`,
            'student': `/api/students/${id}/avatar`,
            'staff': `/api/staff/${id}/avatar`
        };

        const url = `${this.baseURL}${endpointMap[entity]}`;
        const token = this.getToken();

        const formData = new FormData();
        formData.append('avatar', file);

        console.log(`📸 Avatar yuklash: ${entity}/${id}`);

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Authorization': token ? `Bearer ${token}` : ''
                },
                body: formData
            });

            const data = await response.json();
            console.log('📥 Avatar javobi:', data);
            return data;
        } catch (error) {
            console.error('❌ Avatar yuklash xatosi:', error);
            return { success: false, message: error.message };
        }
    },

    async deleteAvatar(entity, id) {
        const endpointMap = {
            'teacher': `/api/teachers/${id}/avatar`,
            'student': `/api/students/${id}/avatar`,
            'staff': `/api/staff/${id}/avatar`
        };
        return this.delete(endpointMap[entity]);
    },

    // ============================================================
    // ⭐ YANGI: LOGO UPLOAD / DELETE (Admin logo)
    // ============================================================
    async uploadLogo(file) {
        const url = `${this.baseURL}/api/auth/logo`;
        const token = this.getToken();

        const formData = new FormData();
        formData.append('logo', file);

        console.log('🎨 Logo yuklash...');

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Authorization': token ? `Bearer ${token}` : ''
                },
                body: formData
            });

            const data = await response.json();
            console.log('📥 Logo javobi:', data);
            return data;
        } catch (error) {
            console.error('❌ Logo yuklash xatosi:', error);
            return { success: false, message: error.message };
        }
    },

    async deleteLogo() {
        return this.delete('/api/auth/logo');
    },

    // ============================================================
    // R2 STATUS
    // ============================================================
    async getR2Status() {
        return this.get('/api/r2/status', {}, false);
    },

    // ============================================================
    // AUTH / PROFILE
    // ============================================================
    async getProfile() {
        return this.get('/api/auth/me', {}, false);
    },

    async updateProfile(data) {
        return this.put('/api/auth/profile', data);
    },

    async updateTheme(theme) {
        try {
            const result = await this.put('/api/auth/theme', { theme });
            if (result._notFound) return { success: true, local: true };
            return result;
        } catch (error) {
            return { success: false, message: error.message };
        }
    },

    async updateLanguage(lang) {
        try {
            const result = await this.put('/api/auth/language', { language: lang });
            if (result._notFound) return { success: true, local: true };
            return result;
        } catch (error) {
            return { success: false, message: error.message };
        }
    },

    // ============================================================
    // DASHBOARD
    // ============================================================
    async getDashboardStats() {
        return this.get('/api/dashboard/stats', {}, false);
    },

    // ============================================================
    // TEACHERS
    // ============================================================
    async getTeachers(params = {}) {
        return this.get('/api/teachers', { ...params, includeLessons: true }, false);
    },

    async getTeacher(id) {
        return this.get(`/api/teachers/${id}`, {}, false);
    },

    async createTeacher(data) {
        return this.post('/api/teachers', data);
    },

    async updateTeacher(id, data) {
        return this.put(`/api/teachers/${id}`, data);
    },

    async deleteTeacher(id) {
        return this.delete(`/api/teachers/${id}`);
    },

    async updateTeacherLocation(id, data) {
        return this.put(`/api/teachers/${id}/location`, data);
    },

    // ============================================================
    // TEACHER LESSONS
    // ============================================================
    async getTeacherLessons(params = {}) {
        return this.get('/api/teacherlessons', params, false);
    },

    async createTeacherLesson(data) {
        return this.post('/api/teacherlessons', data);
    },

    async deleteTeacherLesson(id) {
        return this.delete(`/api/teacherlessons/${id}`);
    },

    async deleteTeacherLessonsByTeacher(teacherId) {
        return this.delete(`/api/teacherlessons?teacherId=${teacherId}`);
    },

    // ============================================================
    // STUDENTS
    // ============================================================
    async getStudents(params = {}) {
        return this.get('/api/students', params, false);
    },

    async getStudent(id) {
        return this.get(`/api/students/${id}`, {}, false);
    },

    async createStudent(data) {
        return this.post('/api/students', data);
    },

    async updateStudent(id, data) {
        return this.put(`/api/students/${id}`, data);
    },

    async deleteStudent(id) {
        return this.delete(`/api/students/${id}`);
    },

    async updateStudentLocation(id, data) {
        return this.put(`/api/students/${id}/location`, data);
    },

    // ============================================================
    // STUDENT LESSONS
    // ============================================================
    async getStudentLessons(params = {}) {
        return this.get('/api/studentlessons', params, false);
    },

    async createStudentLesson(data) {
        return this.post('/api/studentlessons', data);
    },

    async deleteStudentLesson(id) {
        return this.delete(`/api/studentlessons/${id}`);
    },

    async deleteStudentLessonsByStudent(studentId) {
        return this.delete(`/api/studentlessons/student/${studentId}`);
    },

    // ============================================================
    // GROUPS
    // ============================================================
    async getGroups(params = {}) {
        return this.get('/api/groups', params, false);
    },

    async getGroup(id) {
        return this.get(`/api/groups/${id}`, {}, false);
    },

    async createGroup(data) {
        return this.post('/api/groups', data);
    },

    async updateGroup(id, data) {
        return this.put(`/api/groups/${id}`, data);
    },

    async deleteGroup(id) {
        return this.delete(`/api/groups/${id}`);
    },

    async addStudentsToGroup(groupId, studentIds) {
        return this.post(`/api/groups/${groupId}/students`, { studentIds });
    },

    async removeStudentFromGroup(groupId, studentId) {
        return this.delete(`/api/groups/${groupId}/students/${studentId}`);
    },

    async getGroupStats(groupId) {
        return this.get(`/api/groups/${groupId}/stats`, {}, false);
    },

    // ============================================================
    // ATTENDANCES
    // ============================================================
    async getAttendances(params = {}) {
        return this.get('/api/attendances', params, false);
    },

    async createAttendance(data) {
        return this.post('/api/attendances', data);
    },

    // ============================================================
    // ATTENDANCE LOCK
    // ============================================================
    async getLockStatus(date, lockType = 'students') {
        return this.get('/api/attendances/lock-status', {
            date,
            lockType
        }, false);
    },

    async sendAttendanceToTelegram(date, lockType = 'students') {
        return this.post('/api/attendances/send-to-telegram', {
            date,
            lockType
        });
    },

    async unlockAttendance(date, lockType = 'students') {
        return this.post('/api/attendances/unlock', {
            date,
            lockType
        });
    },

    // ============================================================
    // PAYMENTS
    // ============================================================
    async getPayments(params = {}) {
        return this.get('/api/payments', params, false);
    },

    async createPayment(data) {
        return this.post('/api/payments', data);
    },

    async updatePayment(id, data) {
        return this.put(`/api/payments/${id}`, data);
    },

    async deletePayment(id) {
        return this.delete(`/api/payments/${id}`);
    },

    // ============================================================
    // STAFF PAYMENTS
    // ============================================================
    async getAllStaffPayments(params = {}) {
        return this.get('/api/staff-payments', params, false);
    },

    async getStaffPayments(staffId) {
        return this.get(`/api/staff/${staffId}/payments`, {}, false);
    },

    async createStaffPayment(staffId, data) {
        return this.post(`/api/staff/${staffId}/payments`, data);
    },

    async updateStaffPayment(staffId, paymentId, data) {
        return this.put(`/api/staff/${staffId}/payments/${paymentId}`, data);
    },

    async deleteStaffPayment(staffId, paymentId) {
        return this.delete(`/api/staff/${staffId}/payments/${paymentId}`);
    },

    // ============================================================
    // SUBJECTS
    // ============================================================
    async getSubjects() {
        return this.get('/api/subjects', {}, false);
    },

    async createSubject(data) {
        return this.post('/api/subjects', data);
    },

    async updateSubject(id, data) {
        return this.put(`/api/subjects/${id}`, data);
    },

    async deleteSubject(id) {
        return this.delete(`/api/subjects/${id}`);
    },

    // ============================================================
    // STAFF
    // ============================================================
    async getStaff(params = {}) {
        return this.get('/api/staff', params, false);
    },

    async getStaffMember(id) {
        return this.get(`/api/staff/${id}`, {}, false);
    },

    async createStaff(data) {
        return this.post('/api/staff', data);
    },

    async updateStaff(id, data) {
        return this.put(`/api/staff/${id}`, data);
    },

    async deleteStaff(id) {
        return this.delete(`/api/staff/${id}`);
    },

    async updateStaffLocation(id, data) {
        return this.put(`/api/staff/${id}/location`, data);
    },

    async getStaffAttendance(id, params = {}) {
        return this.get(`/api/staff/${id}/attendance`, params, false);
    },

    // ============================================================
    // TELEGRAM SETTINGS
    // ============================================================
    async getTelegramSettings() {
        return this.get('/api/settings/telegram', {}, false);
    },

    async updateTelegramSettings(data) {
        return this.put('/api/settings/telegram', data);
    },

    async testTelegramConnection(lockType = 'students') {
        return this.post('/api/settings/telegram/test', { lockType });
    },

    async deleteTelegramSettings() {
        return this.delete('/api/settings/telegram');
    },

    async setupTelegramWebhook() {
        return this.post('/api/settings/telegram/setup-webhook');
    },

    async getTelegramUsers() {
        return this.get('/api/settings/telegram/users', {}, false);
    },

    async unlinkTelegramUser(userId) {
        return this.delete(`/api/settings/telegram/users/${userId}`);
    },

    // ============================================================
    // NOTIFICATIONS
    // ============================================================
    async getNotifications(params = {}) {
        try {
            const result = await this.get('/api/notifications', params, false);
            if (!result.success && result.status === 0) {
                return { success: true, data: [], message: 'Server bilan bog\'lanib bo\'lmadi' };
            }
            return result;
        } catch (error) {
            return { success: true, data: [], message: 'Xabarlar yuklanmadi' };
        }
    },

    async markNotificationRead(id) {
        return this.post(`/api/notifications/${id}/read`);
    },

    async markAllNotificationsRead() {
        return this.post('/api/notifications/mark-all-read');
    },

    // ============================================================
    // SESSIONS
    // ============================================================
    async getSessions() {
        return this.get('/api/auth/sessions', {}, false);
    },

    async terminateSession(id) {
        return this.delete(`/api/auth/sessions/${id}`);
    },

    async terminateAllSessions() {
        return this.delete('/api/auth/sessions/terminate-all');
    },

    // ============================================================
    // DELETE ACCOUNT
    // ============================================================
    async checkPassword(password) {
        return this.post('/api/auth/check-password', { password });
    },

    async deleteAccount() {
        return this.delete('/api/auth/delete-account');
    },

    // ============================================================
    // TEACHER PANEL
    // ============================================================
    async teacherPanelLogin(phone, password) {
        try {
            const response = await fetch(`${this.baseURL}/api/teacher-panel/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ phone, password })
            });

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('❌ Teacher panel login:', error);
            return { success: false, message: error.message };
        }
    },

    async teacherPanelGetMyGroups() {
        return this.teacherGet('/api/teacher-panel/my-groups', {}, false);
    },

    async teacherPanelGetGroupStats(groupId) {
        return this.teacherGet(`/api/teacher-panel/groups/${groupId}/stats`, {}, false);
    },

    async teacherPanelSetAttendance(data) {
        return this.teacherPost('/api/teacher-panel/attendance', data);
    },

    async teacherPanelSendAll(groupId, date) {
        return this.teacherPost(`/api/teacher-panel/groups/${groupId}/send-all`, { date });
    },

    async teacherPanelSelfAttendance(data) {
        return this.teacherPost('/api/teacher-panel/self-attendance', data);
    },

    teacherPanelLogout() {
        localStorage.removeItem('teacherToken');
        sessionStorage.removeItem('teacherToken');
        localStorage.removeItem('teacherUser');
        sessionStorage.removeItem('teacherUser');
        window.location.href = 'teacher-panel.html';
    },

    saveTeacherAuth(token, teacher) {
        localStorage.setItem('teacherToken', token);
        localStorage.setItem('teacherUser', JSON.stringify(teacher));
    },

    getTeacherUser() {
        const user = localStorage.getItem('teacherUser') || sessionStorage.getItem('teacherUser');
        return user ? JSON.parse(user) : null;
    },

    isTeacherAuthenticated() {
        return !!this.getTeacherToken();
    }
};

// ============================================================
// PAYROLL ENGINE (UTC+5 Toshkent vaqti)
// ============================================================
(function () {
    const TZ5 = 5 * 60 * 60 * 1000;
    function parseWall(iso) {
        const d = iso ? new Date(iso) : new Date();
        if (isNaN(d.getTime())) return null;
        const w = new Date(d.getTime() + TZ5);
        return { year:w.getUTCFullYear(), month:w.getUTCMonth(), date:w.getUTCDate(), hour:w.getUTCHours(), minute:w.getUTCMinutes(), second:w.getUTCSeconds() };
    }
    function wallMs(p) { return Date.UTC(p.year,p.month,p.date,p.hour,p.minute,p.second) - TZ5; }
    function monthlyAt(start,k) {
        const abs=start.month+k, year=start.year+Math.floor(abs/12), month=((abs%12)+12)%12;
        const last=new Date(Date.UTC(year,month+1,0)).getUTCDate();
        return wallMs({year,month,date:Math.min(start.date,last),hour:start.hour,minute:start.minute,second:start.second});
    }
    function pad(n){ return String(n).padStart(2,'0'); }
    function dateLabel(ms){ const d=new Date(ms+TZ5); return pad(d.getUTCDate())+'.'+pad(d.getUTCMonth()+1); }
    function amount(p){ return Number(p.amount)||0; }

    function calculateCycleStatus(entity,payments,nowMs=Date.now(),kind='') {
        const salaryType=entity.salaryType||entity.salarytype||'monthly';
        const timing=entity.paymentTiming||entity.paymenttiming||'end';
        const startIso=entity.workStartDate||entity.workstartdate||entity.createdAt||entity.createdat;
        const periodAmount=Number(entity.monthlyPayment??entity.monthlypayment??entity.salary??0)||0;
        const status=String(entity.status||'').toLowerCase();
        if(status==='frozen'||status==='inactive'||periodAmount<=0) return {dueCount:0,totalDebt:0,nextDueAt:null,msUntilNextDue:null,periods:[]};
        const start=parseWall(startIso); if(!start) return {dueCount:0,totalDebt:0,nextDueAt:null,msUntilNextDue:null,periods:[]};
        const startMs=wallMs(start);
        const cycle=k=>salaryType==='daily'?startMs+k*86400000:monthlyAt(start,k);
        let duePeriods=0,nextDueAt=null;
        if(timing==='advance'){
            let k=0; while(cycle(k)<=nowMs){duePeriods++;k++;} nextDueAt=cycle(k);
        } else {
            let k=1; while(cycle(k)<=nowMs){duePeriods++;k++;} nextDueAt=cycle(k);
        }
        const id=String(entity.id||entity._id||entity.staffId||entity.teacherId||entity.studentId||'');
        const paidList=(payments||[]).filter(p=>{
            if(String(p.status||'').toLowerCase()!=='paid') return false;
            const pt=p.paymenttype||p.paymentType||(kind==='student'?'student_fee':'');
            if(kind==='teacher'&&pt!=='teacher_salary') return false;
            if(kind==='student'&&pt==='teacher_salary') return false;
            let pid='';
            if(kind==='staff') pid=p.staffid||p.staffId||p.staff_id;
            if(kind==='teacher') pid=p.teacherid||p.teacherId||p.teacher_id;
            if(kind==='student') pid=p.studentid||p.studentId||p.student_id;
            return !pid||String(pid)===id;
        }).sort((a,b)=>new Date(a.paidat||a.paidAt||a.createdat||a.createdAt||0)-new Date(b.paidat||b.paidAt||b.createdat||b.createdAt||0));
        const totalPaid=paidList.reduce((s,p)=>s+amount(p),0);
        let remaining=totalPaid, periods=[];
        for(let i=1;i<=duePeriods;i++){
            const paid=Math.max(0,Math.min(periodAmount,remaining)); remaining=Math.max(0,remaining-paid);
            const a=cycle(i-1), b=cycle(i); const debt=Math.max(0,periodAmount-paid);
            const label=salaryType==='daily'?`${i}-kun (${dateLabel(a)})`:`${i}-oy (${dateLabel(a)} - ${dateLabel(b)})`;
            periods.push({periodIndex:i,periodLabel:label,startMs:a,endMs:b,expected:periodAmount,paid,debt});
        }
        const dueCount=periods.filter(p=>p.debt>0).length;
        const totalDebt=Math.max(0,duePeriods*periodAmount-totalPaid);
        return {dueCount,totalDebt,nextDueAt,msUntilNextDue:nextDueAt==null?null:Math.max(0,nextDueAt-nowMs),periods};
    }

    function formatCountdown(ms){
        if(ms==null)return '—'; let s=Math.max(0,Math.floor(ms/1000)); const d=Math.floor(s/86400); s%=86400;
        const h=Math.floor(s/3600); s%=3600; const m=Math.floor(s/60), sec=s%60;
        const clock=pad(h)+':'+pad(m)+':'+pad(sec); return d>0?d+' kun '+clock:clock;
    }

    async function initSidebarBadges(){
        const token=localStorage.getItem('customerToken')||sessionStorage.getItem('customerToken');
        if(!token)return;
        const page=(window.location.pathname.split('/').pop()||'index.html').toLowerCase(); if(page==='index.html')return;
        const [sr,sp,tr,st,pr]=await Promise.all([API.getStaff({},false),API.getAllStaffPayments({limit:1000}),API.getTeachers({},false),API.getStudents({},false),API.getPayments({limit:1000})]);
        let staff=sr.data||sr||[], staffPayments=sp.data||sp||[], teachers=tr.data||tr||[], students=st.data||st||[], payments=pr.data||pr||[];
        [staff,staffPayments,teachers,students,payments].forEach((v,i,a)=>{if(!Array.isArray(a[i]))a[i]=[];});
        const update=()=>{
            const now=Date.now();
            const activeStaff=staff.filter(e=>!['frozen','inactive'].includes(String(e.status||'').toLowerCase()));
            const activeTeachers=teachers.filter(e=>!['frozen','inactive'].includes(String(e.status||'').toLowerCase()));
            const activeStudents=students.filter(e=>!['frozen','inactive'].includes(String(e.status||'').toLowerCase()));
            const counts=[
                ['staff.html',activeStaff.reduce((n,e)=>n+calculateCycleStatus(e,staffPayments,now,'staff').dueCount,0)],
                ['teachers.html',activeTeachers.reduce((n,e)=>n+calculateCycleStatus(e,payments,now,'teacher').dueCount,0)],
                ['students.html',activeStudents.reduce((n,e)=>n+calculateCycleStatus(e,payments,now,'student').dueCount,0)]
            ];
            counts.forEach(([pattern,count])=>document.querySelectorAll('a.nav-link[href*="'+pattern+'"]').forEach(link=>{
                let badge=link.querySelector(':scope > .nav-due-badge');
                if(!badge){badge=document.createElement('span');badge.className='nav-due-badge';link.appendChild(badge);}
                badge.textContent=String(count);badge.style.display=count>0?'inline-flex':'none';badge.setAttribute('aria-label',count+' to\'lov vaqti kelgan');
            }));
        }; update();
        if(!window.__payrollSidebarTimer) window.__payrollSidebarTimer=setInterval(update,1000);
    }

    window.PayrollEngine={calculateCycleStatus,formatCountdown,initSidebarBadges,injectPayrollFields,getPayrollValues,defaultTashkentDateTime}; window.API=API;
    document.addEventListener('DOMContentLoaded',initSidebarBadges);
    window.addEventListener('crm:payroll-updated',()=>{API.clearCache();initSidebarBadges();});
})();

console.log('✅ api.js yuklandi (v3.2 — Logo Upload)');
console.log('📡 API baseURL:', API.baseURL);

// ============================================================
// HELPER FUNCTIONS FOR MODULE FORMS
// ============================================================
(function () {
    'use strict';

    function defaultTashkentDateTime(iso){
        const d=iso?new Date(iso):new Date(); const w=new Date(d.getTime()+TZ5);
        return `${w.getUTCFullYear()}-${pad(w.getUTCMonth()+1)}-${pad(w.getUTCDate())}T${pad(w.getUTCHours())}:${pad(w.getUTCMinutes())}`;
    }
    function injectPayrollFields(form,prefix,label='Qachondan ishga / darsga tushsin?'){
        if(!form||form.querySelector('[data-payroll-fields]'))return;
        const entity=window.__payrollEntityContext||{};
        const box=document.createElement('div'); box.setAttribute('data-payroll-fields',''); box.style.cssText='grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:4px';
        box.innerHTML=`<div><label>To'lov turi</label><select id="${prefix}SalaryType" name="salaryType"><option value="monthly">Oylik</option><option value="daily">Kunlik</option></select></div>
        <div><label>To'lov vaqti</label><select id="${prefix}PaymentTiming" name="paymentTiming"><option value="advance">Oldidan (boshida)</option><option value="end">Oxirida (tugaganda)</option></select></div>
        <div><label>${label}</label><input type="datetime-local" id="${prefix}WorkStartDate" name="workStartDate"></div>`;
        form.appendChild(box);
        const st=box.querySelector(`#${prefix}SalaryType`), pt=box.querySelector(`#${prefix}PaymentTiming`), ws=box.querySelector(`#${prefix}WorkStartDate`);
        if(entity.salaryType)st.value=entity.salaryType; if(entity.paymentTiming)pt.value=entity.paymentTiming; if(entity.workStartDate)ws.value=defaultTashkentDateTime(entity.workStartDate); else ws.value=defaultTashkentDateTime();
        st.addEventListener('change',()=>document.dispatchEvent(new CustomEvent('payroll:salary-type-change',{detail:{prefix,value:st.value}})));
    }
    function getPayrollValues(form,prefix){
        return {salaryType:form?.querySelector(`#${prefix}SalaryType`)?.value||'monthly',paymentTiming:form?.querySelector(`#${prefix}PaymentTiming`)?.value||'end',workStartDate:form?.querySelector(`#${prefix}WorkStartDate`)?.value||null};
    }

    window.PayrollHelpers={ defaultTashkentDateTime, injectPayrollFields, getPayrollValues };
})();
