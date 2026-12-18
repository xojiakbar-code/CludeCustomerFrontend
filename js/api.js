// ============================================================
// API - ADMIN-CUSTOMER (v3.4 - DEBTS + SERVER TIME SYNC)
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

    getTeacherToken() {
        return localStorage.getItem('teacherToken') || sessionStorage.getItem('teacherToken');
    },

    getHeaders(isTeacher = false) {
        const token = isTeacher ? this.getTeacherToken() : this.getToken();
        return {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': token ? `Bearer ${token}` : '',
            'X-Client-Version': '3.4.0',
            'X-Client-Platform': 'web'
        };
    },

    // ============================================================
    // ASOSIY REQUEST
    // ============================================================
    async request(endpoint, options = {}, retryCount = 0, useCache = true, isTeacher = false) {
        const cacheKey = `${options.method || 'GET'}:${endpoint}`;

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

            if (data && data.serverNow && typeof Utils !== 'undefined' && typeof Utils.syncServerTime === 'function') {
                Utils.syncServerTime(data.serverNow);
            }
            if (data && data.debtSyncError) {
                console.error('❌ Qarz sinxronlash xatosi:', data.debtSyncError);
            }

            if (response.status === 401) {
                if (!isTeacher) {
                    localStorage.removeItem('customerToken');
                    sessionStorage.removeItem('customerToken');

                    const currentPage = window.location.pathname;
                    if (!currentPage.includes('index.html') && currentPage !== '/') {
                        window.location.href = 'index.html';
                    }
                }
                return { ...data, success: false, status: 401, message: data?.message || "Ruxsat yo'q!" };
            }

            if (response.status === 403) {
                return { ...data, success: false, status: 403, message: data?.message || "Ruxsat yo'q!" };
            }

            if (!response.ok) {
                const baseMsg = data?.message || 'Xatolik yuz berdi!';
                const detail = data?.error && data.error !== baseMsg && !baseMsg.includes(data.error)
                    ? `: ${data.error}` : '';
                return { ...data, success: false, status: response.status, message: baseMsg + detail };
            }

            if (useCache && (!options.method || options.method === 'GET') && data.success && !isTeacher) {
                this._cache[cacheKey] = { data, time: Date.now() };
            }

            return data;
        } catch (error) {
            if (error.name === 'AbortError') {
                return {
                    success: false,
                    message: "Server javob bermadi. Iltimos, qayta urinib ko'ring.",
                    status: 408,
                    timeout: true
                };
            }

            return {
                success: false,
                message: 'Server bilan aloqa uzildi (server qayta ishga tushayotgan bo\'lishi mumkin). Bir necha soniyadan keyin qayta urinib ko\'ring.',
                status: 0,
                networkError: true,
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
        // /auth/me hech qachon keshlanmaydi: eski avatar/logo qaytib kelmasin (b135)
        const noCache = normalizedEndpoint.startsWith('/api/auth/me');
        return this.request(url, { method: 'GET' }, 0, noCache ? false : useCache);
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
            'staff': `/api/staff/${id}/avatar`,
            'group': `/api/groups/${id}/avatar`
        };

        const url = `${this.baseURL}${endpointMap[entity]}`;
        const token = this.getToken();

        const formData = new FormData();
        formData.append('avatar', file);

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Authorization': token ? `Bearer ${token}` : ''
                },
                body: formData
            });

            return await response.json();
        } catch (error) {
            return { success: false, message: error.message };
        }
    },

    async deleteAvatar(entity, id) {
        const endpointMap = {
            'teacher': `/api/teachers/${id}/avatar`,
            'student': `/api/students/${id}/avatar`,
            'staff': `/api/staff/${id}/avatar`,
            'group': `/api/groups/${id}/avatar`
        };
        return this.delete(endpointMap[entity]);
    },

    // ============================================================
    // LOGO UPLOAD / DELETE
    // ============================================================
    async uploadLogo(file, onProgress) {
        const url = `${this.baseURL}/api/auth/logo`;
        const token = this.getToken();
        const formData = new FormData();
        formData.append('logo', file);
        this.clearCache();
        return new Promise((resolve) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', url);
            if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
            xhr.upload.onprogress = (ev) => {
                if (ev.lengthComputable && typeof onProgress === 'function') {
                    onProgress(Math.min(99, Math.round(ev.loaded / ev.total * 100)));
                }
            };
            xhr.onload = () => {
                try { resolve(JSON.parse(xhr.responseText)); }
                catch (e) { resolve({ success: false, message: 'Server xatosi: ' + xhr.status }); }
            };
            xhr.onerror = () => resolve({ success: false, message: 'Tarmoq xatosi!' });
            xhr.timeout = 60000;
            xhr.ontimeout = () => resolve({ success: false, message: 'Server javob bermadi, qayta urinib ko\'ring!' });
            xhr.onabort = () => resolve({ success: false, message: 'Yuklash bekor qilindi!' });
            xhr.send(formData);
        });
    },

    async deleteLogo() {
        return this.delete('/api/auth/logo');
    },

    // ============================================================
    // PROFIL RASMI UPLOAD / DELETE
    // ============================================================
    async uploadProfileAvatar(file, onProgress) {
        const url = `${this.baseURL}/api/auth/avatar`;
        const token = this.getToken();
        const formData = new FormData();
        formData.append('avatar', file);
        this.clearCache();
        return new Promise((resolve) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', url);
            if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
            xhr.upload.onprogress = (ev) => {
                if (ev.lengthComputable && typeof onProgress === 'function') {
                    onProgress(Math.min(99, Math.round(ev.loaded / ev.total * 100)));
                }
            };
            xhr.onload = () => {
                try { resolve(JSON.parse(xhr.responseText)); }
                catch (e) { resolve({ success: false, message: 'Server javobi noto\'g\'ri!' }); }
            };
            xhr.onerror = () => resolve({ success: false, message: 'Tarmoq xatosi!' });
            xhr.timeout = 60000;
            xhr.ontimeout = () => resolve({ success: false, message: 'Server javob bermadi, qayta urinib ko\'ring!' });
            xhr.onabort = () => resolve({ success: false, message: 'Yuklash bekor qilindi!' });
            xhr.send(formData);
        });
    },

    async deleteProfileAvatar() {
        return this.delete('/api/auth/avatar');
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

    async getMapCenter() {
        return this.get('/api/settings/map-center', {}, false);
    },

    async saveMapCenter(data) {
        return this.put('/api/settings/map-center', data);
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
        return this.get('/api/attendances/lock-status', { date, lockType }, false);
    },

    async sendAttendanceToTelegram(date, lockType = 'students') {
        return this.post('/api/attendances/send-to-telegram', { date, lockType });
    },

    async unlockAttendance(date, lockType = 'students') {
        return this.post('/api/attendances/unlock', { date, lockType });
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
    // DEBTS (QARZLAR)
    // ============================================================
    async getDebts(params = {}) {
        return this.get('/api/debts', params, false);
    },

    async getDebtsSummary(entityType = '') {
        const params = entityType ? { entityType } : {};
        return this.get('/api/debts/summary', params, false);
    },

    async payDebt(debtId, data = {}) {
        return this.post(`/api/debts/${debtId}/pay`, data);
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
                return { success: true, data: [], message: "Server bilan bog'lanib bo'lmadi" };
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

    async createGoalAlert(data) {
        return this.post('/api/notifications/goal-alert', data);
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

            return await response.json();
        } catch (error) {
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

console.log('✅ api.js yuklandi (v3.4 — Debts + Server Time Sync)');
