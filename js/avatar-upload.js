// ============================================================
// AVATAR UPLOAD - Kamera + Galareya (Rasm, GIF, Video)
// ⭐ Rasm / GIF / MP4 / WEBM, max 5 MB, video max 20 soniya
// ⭐ Fayl haqiqatan rasm yoki video ekani brauzerda ham tekshiriladi
// ⭐ Kerak: js/avatar-media.js oldin ulangan bo'lishi kerak
// ============================================================

const AvatarUpload = {
    currentStream: null,
    currentEntity: null,
    currentId: null,
    currentCallback: null,
    facingMode: 'user',
    availableCameras: [],
    _objectUrls: [],

    ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'],
    ACCEPT: 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm',
    MAX_SIZE: 5 * 1024 * 1024,
    MAX_VIDEO_SECONDS: 20,

    DEFAULT_AVATAR: 'data:image/svg+xml;utf8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150" viewBox="0 0 24 24" fill="none" stroke="#8E8E93" stroke-width="1">' +
        '<circle cx="12" cy="12" r="10"/>' +
        '<circle cx="12" cy="10" r="3"/>' +
        '<path d="M6 20c0-3 3-5 6-5s6 2 6 5"/>' +
        '</svg>'
    ),

    // ------------------------------------------------------------
    // FAYL TURI / TEKSHIRUV
    // ------------------------------------------------------------
    _resolveType(file) {
        let t = String((file && file.type) || '').toLowerCase();
        if (t === 'image/jpg') t = 'image/jpeg';
        if (!t || t === 'application/octet-stream') {
            const ext = String((file && file.name) || '').split('.').pop().toLowerCase();
            const map = {
                jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
                gif: 'image/gif', mp4: 'video/mp4', webm: 'video/webm'
            };
            t = map[ext] || t;
        }
        return t;
    },

    isVideo(file) { return this._resolveType(file).startsWith('video/'); },

    // Faqat oddiy rasm kesiladi (cropper). GIF va video kesilmaydi, aks holda animatsiya yo'qoladi.
    needsCrop(file) {
        const t = this._resolveType(file);
        return t.startsWith('image/') && t !== 'image/gif';
    },

    _probeVideo(file) {
        return new Promise((resolve) => {
            const v = document.createElement('video');
            const url = URL.createObjectURL(file);
            let done = false;
            let timer = null;

            const finish = (res) => {
                if (done) return;
                done = true;
                clearTimeout(timer);
                v.removeAttribute('src');
                try { v.load(); } catch (e) {}
                URL.revokeObjectURL(url);
                resolve(res);
            };

            timer = setTimeout(() => finish({ ok: false, error: 'Videoni o\'qib bo\'lmadi (vaqt tugadi)!' }), 8000);

            v.preload = 'metadata';
            v.muted = true;
            v.onloadedmetadata = () => {
                const d = v.duration;
                if (isFinite(d) && d > this.MAX_VIDEO_SECONDS + 0.5) {
                    finish({ ok: false, error: 'Video ' + this.MAX_VIDEO_SECONDS + ' soniyadan uzun bo\'lmasligi kerak! (Sizniki: ' + Math.round(d) + ' soniya)' });
                } else {
                    finish({ ok: true, duration: d });
                }
            };
            v.onerror = () => finish({ ok: false, error: 'Bu fayl haqiqiy video emas yoki brauzer uni o\'qiy olmadi!' });
            v.src = url;
        });
    },

    _probeImage(file) {
        return new Promise((resolve) => {
            const img = new Image();
            const url = URL.createObjectURL(file);
            img.onload = () => { URL.revokeObjectURL(url); resolve({ ok: true }); };
            img.onerror = () => { URL.revokeObjectURL(url); resolve({ ok: false, error: 'Bu fayl haqiqiy rasm emas!' }); };
            img.src = url;
        });
    },

    async validateFile(file) {
        if (!file) return { ok: false, error: 'Fayl tanlanmadi!' };
        const t = this._resolveType(file);

        if (!this.ALLOWED_TYPES.includes(t)) {
            return { ok: false, error: 'Faqat rasm (JPEG, PNG, WEBP, GIF) yoki video (MP4, WEBM) yuklash mumkin!' };
        }
        if (file.size === 0) return { ok: false, error: 'Fayl bo\'sh!' };
        if (file.size > this.MAX_SIZE) {
            return { ok: false, error: 'Fayl hajmi 5 MB dan oshmasligi kerak! (Sizniki: ' + (file.size / 1024 / 1024).toFixed(1) + ' MB)' };
        }

        const probe = t.startsWith('video/') ? await this._probeVideo(file) : await this._probeImage(file);
        if (!probe.ok) return probe;

        return { ok: true, type: t };
    },

    _toast(msg) {
        if (typeof showError === 'function') showError(msg);
        else alert(msg);
    },

    // ------------------------------------------------------------
    // MODAL OCHISH
    // ------------------------------------------------------------
    open(entity, id, currentAvatar = null) {
        this.currentEntity = entity;
        this.currentId = id;
        this.currentCallback = null;
        this.facingMode = 'user';
        this._buildModal(currentAvatar);
    },

    openForNew(entity, callback) {
        this.currentEntity = entity;
        this.currentId = null;
        this.currentCallback = callback;
        this.facingMode = 'user';
        this._buildModal(null);
    },

    // Galareyadan tanlash (rasm / GIF / video)
    openFilePicker(callback) {
        const oldInput = document.getElementById('directAvatarInput');
        if (oldInput) oldInput.remove();

        const input = document.createElement('input');
        input.type = 'file';
        input.id = 'directAvatarInput';
        input.accept = this.ACCEPT;
        input.style.cssText = 'position:fixed;top:-1000px;left:-1000px;opacity:0;';
        document.body.appendChild(input);

        input.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            const cleanup = () => { if (input.parentElement) input.remove(); };
            if (!file) { cleanup(); return; }

            const result = await AvatarUpload.validateFile(file);
            if (!result.ok) {
                AvatarUpload._toast(result.error);
                cleanup();
                return;
            }

            cleanup();
            if (typeof callback === 'function') callback(file);
        });

        input.click();
    },

    // ------------------------------------------------------------
    // PREVIEW
    // ------------------------------------------------------------
    _injectStyles() {
        if (document.getElementById('avatarPreviewVideoStyles')) return;
        const s = document.createElement('style');
        s.id = 'avatarPreviewVideoStyles';
        s.textContent =
            '.avatar-preview-video{width:140px;height:140px;border-radius:50%;object-fit:cover;' +
            'border:4px solid var(--g-card-border,#ddd);background:var(--bg-hover,#eee);}' +
            'video.profile-avatar-img{width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;}';
        document.head.appendChild(s);
    },

    _setPreview(source, isVideo) {
        const box = document.querySelector('#avatarUploadModal .avatar-preview');
        if (!box) return;

        let src = source;
        if (typeof Blob !== 'undefined' && source instanceof Blob) {
            src = URL.createObjectURL(source);
            this._objectUrls.push(src);
        }

        box.innerHTML = isVideo
            ? '<video id="avatarPreviewImg" class="avatar-preview-video" src="' + src + '" autoplay loop muted playsinline></video>'
            : '<img id="avatarPreviewImg" src="' + src + '" alt="Avatar" />';
    },

    _revokeUrls() {
        this._objectUrls.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) {} });
        this._objectUrls = [];
    },

    // ------------------------------------------------------------
    // MODAL QURISH
    // ------------------------------------------------------------
    _buildModal(currentAvatar) {
        const oldModal = document.getElementById('avatarUploadModal');
        if (oldModal) oldModal.remove();

        this.stopCamera();
        this._injectStyles();

        const modal = document.createElement('div');
        modal.className = 'avatar-modal show';
        modal.id = 'avatarUploadModal';

        const previewSrc = currentAvatar || this.DEFAULT_AVATAR;
        const previewIsVideo = !!currentAvatar && window.AvatarMedia && window.AvatarMedia.isVideoUrl(currentAvatar);

        modal.innerHTML = `
            <div class="avatar-modal-content">
                <div class="avatar-modal-header">
                    <h3><i class="fas fa-camera"></i> Profil rasmini o'zgartirish</h3>
                    <button class="avatar-modal-close" type="button" onclick="AvatarUpload.close()">×</button>
                </div>

                <div class="avatar-preview">
                    ${previewIsVideo
                        ? `<video id="avatarPreviewImg" class="avatar-preview-video" src="${previewSrc}" autoplay loop muted playsinline></video>`
                        : `<img id="avatarPreviewImg" src="${previewSrc}" alt="Avatar" />`}
                </div>

                <div class="avatar-methods" id="avatarMethods">
                    <button class="avatar-method-btn" id="openCameraBtn" type="button">
                        <div class="method-icon"><i class="fas fa-camera"></i></div>
                        <div class="method-info"><strong>Kamera</strong><small>Rasmga olish</small></div>
                    </button>
                    <button class="avatar-method-btn" id="openFileBtn" type="button">
                        <div class="method-icon"><i class="fas fa-upload"></i></div>
                        <div class="method-info"><strong>Galareya</strong><small>Rasm, GIF yoki video (5 MB, 20 son.)</small></div>
                    </button>
                </div>

                <div id="cameraView" class="camera-view" style="display:none;">
                    <video id="cameraVideo" autoplay playsinline muted></video>

                    <div class="camera-mask-overlay">
                        <div class="camera-circle-guide"></div>
                    </div>
                    <div class="camera-hint-text">Yuzingizni yashil doiraga to'g'rilang</div>

                    <button class="camera-switch" id="switchCameraBtn" type="button" title="Kamerani almashtirish">
                        <i class="fas fa-sync-alt"></i>
                    </button>

                    <div class="camera-controls">
                        <button class="camera-btn camera-cancel" type="button" id="cancelCameraBtn">
                            <i class="fas fa-times"></i>
                        </button>
                        <button class="camera-btn camera-capture" type="button" id="captureBtn">
                            <div class="inner-circle"></div>
                        </button>
                        <div class="spacer"></div>
                    </div>
                </div>

                <canvas id="cameraCanvas" style="display:none;"></canvas>
                <div id="avatarUploadStatus" class="avatar-status"></div>
            </div>
        `;

        document.body.appendChild(modal);

        if (!document.getElementById('cameraMaskStyles')) {
            const style = document.createElement('style');
            style.id = 'cameraMaskStyles';
            style.textContent = `
                .avatar-modal-content { max-width: 540px !important; padding: 20px !important; }
                .camera-view { position: relative !important; width: 100% !important; aspect-ratio: 3 / 4 !important; max-height: 60vh !important; border-radius: 20px !important; margin-bottom: 10px !important; background: #000; overflow: hidden; }
                .camera-view video { position: absolute !important; top: 0 !important; left: 0 !important; width: 100% !important; height: 100% !important; object-fit: cover !important; }
                .camera-view::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 120px; background: linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 100%); pointer-events: none; z-index: 4; }
                .camera-mask-overlay { position: absolute; inset: 0; pointer-events: none; display: flex; align-items: center; justify-content: center; z-index: 5; }
                .camera-circle-guide { width: 240px; height: 240px; border-radius: 50%; box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.55); border: 3px dashed var(--cf-green-bottom, #1ba34f); box-sizing: border-box; position: relative; animation: pulseGuide 2s infinite; }
                @keyframes pulseGuide { 0%, 100% { border-color: var(--cf-green-bottom, #1ba34f); box-shadow: 0 0 0 9999px rgba(0,0,0,0.55), 0 0 15px rgba(27,163,79,0.3); } 50% { border-color: var(--cf-green-text, #5be39b); box-shadow: 0 0 0 9999px rgba(0,0,0,0.55), 0 0 25px rgba(27,163,79,0.6); } }
                .camera-hint-text { position: absolute; bottom: 110px; left: 50%; transform: translateX(-50%); color: #fff; font-size: 0.85rem; font-weight: 500; text-align: center; text-shadow: 0 2px 6px rgba(0,0,0,0.8); z-index: 6; pointer-events: none; width: 100%; }
                .camera-controls { position: absolute !important; bottom: 25px !important; left: 0; right: 0; display: flex !important; justify-content: center !important; align-items: center !important; gap: 40px !important; z-index: 10 !important; }
                .spacer { width: 56px; height: 56px; }
                .camera-cancel { width: 56px !important; height: 56px !important; background: rgba(255, 255, 255, 0.15) !important; backdrop-filter: blur(15px) !important; -webkit-backdrop-filter: blur(15px) !important; border: 1px solid rgba(255, 255, 255, 0.3) !important; color: #fff !important; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: all 0.2s ease; }
                .camera-cancel i { font-size: 1.2rem !important; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5)); }
                .camera-cancel:active { transform: scale(0.9); background: rgba(255, 60, 60, 0.4) !important; }
                .camera-capture { width: 76px !important; height: 76px !important; background: transparent !important; border: 4px solid #fff !important; border-radius: 50%; display: flex; align-items: center; justify-content: center; padding: 0; transition: transform 0.1s ease; box-shadow: 0 4px 15px rgba(0,0,0,0.3); box-sizing: border-box; }
                .camera-capture .inner-circle { width: 58px; height: 58px; background: #fff; border-radius: 50%; transition: all 0.15s ease; }
                .camera-capture:active { transform: scale(0.95); }
                .camera-capture:active .inner-circle { background: #b0b0b0; transform: scale(0.9); }
                .camera-switch { position: absolute; top: 20px; right: 20px; width: 44px; height: 44px; border-radius: 50%; background: rgba(255, 255, 255, 0.15); backdrop-filter: blur(10px); border: 1px solid rgba(255, 255, 255, 0.3); color: #fff; display: flex; align-items: center; justify-content: center; z-index: 10; font-size: 1rem; }
            `;
            document.head.appendChild(style);
        }

        document.getElementById('openCameraBtn').addEventListener('click', () => this.openCamera());
        document.getElementById('openFileBtn').addEventListener('click', () => {
            const cb = this.currentCallback;
            this.close();
            this.openFilePicker((file) => {
                if (cb) cb(file);
                else this.handleFile(file);
            });
        });

        document.getElementById('captureBtn').addEventListener('click', () => this.capturePhoto());
        document.getElementById('cancelCameraBtn').addEventListener('click', () => this.closeCamera());
        document.getElementById('switchCameraBtn').addEventListener('click', () => this.switchCamera());
    },

    // ------------------------------------------------------------
    // KAMERA
    // ------------------------------------------------------------
    async openCamera() {
        try {
            const video = document.getElementById('cameraVideo');
            const cameraView = document.getElementById('cameraView');
            const methods = document.getElementById('avatarMethods');

            if (!video || !cameraView) return;
            if (methods) methods.style.display = 'none';
            cameraView.style.display = 'block';

            await this.loadAvailableCameras();

            this.currentStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: this.facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
                audio: false
            });
            video.srcObject = this.currentStream;
            await new Promise((resolve) => { video.onloadedmetadata = () => { video.play(); resolve(); }; });

            const switchBtn = document.getElementById('switchCameraBtn');
            if (switchBtn) switchBtn.style.display = this.availableCameras.length > 1 ? 'flex' : 'none';

            this.showStatus('📸 Kamera ochildi. Yuzingizni doiraga to\'g\'rilang.', 'loading');
        } catch (error) {
            const cameraView = document.getElementById('cameraView');
            const methods = document.getElementById('avatarMethods');
            if (cameraView) cameraView.style.display = 'none';
            if (methods) methods.style.display = 'grid';
            this.showStatus('Kameraga ruxsat berilmadi yoki xatolik!', 'error');
        }
    },

    async loadAvailableCameras() {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            this.availableCameras = devices.filter(d => d.kind === 'videoinput');
        } catch (e) { this.availableCameras = []; }
    },

    async switchCamera() {
        try {
            if (this.currentStream) { this.currentStream.getTracks().forEach(t => t.stop()); this.currentStream = null; }
            this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
            const video = document.getElementById('cameraVideo');
            if (!video) return;
            this.currentStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: this.facingMode } }, audio: false
            });
            video.srcObject = this.currentStream;
            await video.play();
            this.showStatus('🔄 Kamera almashtirildi', 'loading');
        } catch (error) { this.showStatus('Almashtirish imkoni yo\'q', 'error'); }
    },

    stopCamera() {
        if (this.currentStream) { this.currentStream.getTracks().forEach(t => t.stop()); this.currentStream = null; }
        const video = document.getElementById('cameraVideo');
        if (video) video.srcObject = null;
        const cameraView = document.getElementById('cameraView');
        const methods = document.getElementById('avatarMethods');
        if (cameraView) cameraView.style.display = 'none';
        if (methods) methods.style.display = 'grid';
        const switchBtn = document.getElementById('switchCameraBtn');
        if (switchBtn) switchBtn.style.display = 'none';
    },

    closeCamera() {
        this.stopCamera();
        const statusEl = document.getElementById('avatarUploadStatus');
        if (statusEl) { statusEl.className = 'avatar-status'; statusEl.textContent = ''; }
    },

    close() {
        this.stopCamera();
        this._revokeUrls();
        const modal = document.getElementById('avatarUploadModal');
        if (modal) modal.remove();
    },

    async capturePhoto() {
        const video = document.getElementById('cameraVideo');
        const canvas = document.getElementById('cameraCanvas');
        if (!video || !canvas) return;

        if (!video.videoWidth) { this.showStatus('Kamera hali tayyor emas!', 'error'); return; }

        try {
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = video.videoWidth;
            tempCanvas.height = video.videoHeight;
            const tempCtx = tempCanvas.getContext('2d');

            tempCtx.translate(tempCanvas.width, 0);
            tempCtx.scale(-1, 1);
            tempCtx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);

            const size = Math.min(tempCanvas.width, tempCanvas.height);
            const startX = (tempCanvas.width - size) / 2;
            const startY = (tempCanvas.height - size) / 2;

            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(tempCanvas, startX, startY, size, size, 0, 0, size, size);

            this._setPreview(canvas.toDataURL('image/jpeg'), false);
            this.stopCamera();

            canvas.toBlob(async (blob) => {
                const file = new File([blob], 'avatar_' + Date.now() + '.jpg', { type: 'image/jpeg' });
                if (this.currentCallback) { this.currentCallback(file); this.close(); }
                else { await this.handleFile(file); }
            }, 'image/jpeg', 0.9);

        } catch (error) { this.showStatus('Rasmga olishda xatolik!', 'error'); }
    },

    // ------------------------------------------------------------
    // FAYLNI QAYTA ISHLASH VA YUKLASH
    // ------------------------------------------------------------
    async handleFile(file) {
        this.showStatus('Fayl tekshirilmoqda...', 'loading');

        const result = await this.validateFile(file);
        if (!result.ok) {
            this.showStatus(result.error, 'error');
            return;
        }

        this._setPreview(file, result.type.startsWith('video/'));
        await this.uploadFile(file);
    },

    async uploadFile(file) {
        const statusEl = document.getElementById('avatarUploadStatus');
        if (statusEl) { statusEl.textContent = '⏳ Yuklanmoqda...'; statusEl.className = 'avatar-status loading'; }

        try {
            const token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
            const formData = new FormData();
            formData.append('avatar', file);

            const endpointMap = {
                'teacher': '/api/teachers/' + this.currentId + '/avatar',
                'student': '/api/students/' + this.currentId + '/avatar',
                'staff': '/api/staff/' + this.currentId + '/avatar'
            };

            const endpoint = endpointMap[this.currentEntity];
            if (!endpoint) throw new Error('Noto\'g\'ri entity');

            const response = await fetch(window.__API_BASE_URL__ + endpoint, {
                method: 'POST', headers: { 'Authorization': 'Bearer ' + token }, body: formData
            });
            const data = await response.json();

            if (data.success) {
                if (statusEl) { statusEl.textContent = '✅ Yuklandi!'; statusEl.className = 'avatar-status success'; }
                if (data.avatar) {
                    const isVid = data.mediaType === 'video' ||
                        (window.AvatarMedia && window.AvatarMedia.isVideoUrl(data.avatar));
                    this._setPreview(data.avatar, isVid);
                }

                setTimeout(() => {
                    this.close();
                    if (typeof loadTeacherProfile === 'function') loadTeacherProfile();
                    else if (typeof loadStudentProfile === 'function') loadStudentProfile();
                    else if (typeof loadStaffProfile === 'function' && typeof staffId !== 'undefined') loadStaffProfile(staffId);
                    else location.reload();
                }, 1200);
            } else {
                this.showStatus(data.message || 'Yuklashda xatolik!', 'error');
            }
        } catch (error) { this.showStatus('Tarmoq xatosi!', 'error'); }
    },

    showStatus(message, type) {
        const statusEl = document.getElementById('avatarUploadStatus');
        if (!statusEl) return;
        statusEl.textContent = message;
        statusEl.className = 'avatar-status ' + type;
    }
};

console.log('✅ avatar-upload.js yuklandi (Rasm, GIF va Video, 5 MB / 20 soniya)');
