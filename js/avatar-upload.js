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
    currentDeviceId: null,
    _switchingCamera: false,
    pendingFile: null,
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
        this.currentDeviceId = null;
        this._buildModal(currentAvatar);
    },

    openForNew(entity, callback) {
        this.currentEntity = entity;
        this.currentId = null;
        this.currentCallback = callback;
        this.facingMode = 'user';
        this.currentDeviceId = null;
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

                    <div class="camera-topbar">
                        <button class="camera-icon-btn camera-cancel" type="button" id="cancelCameraBtn" title="Yopish" aria-label="Yopish">
                            <i class="fas fa-times"></i>
                        </button>
                        <div class="camera-title">Rasmga olish</div>
                        <div class="camera-topbar-spacer"></div>
                    </div>

                    <div class="camera-hint-text">Yuzingizni doiraga to'g'rilang</div>

                    <div class="camera-controls">
                        <div class="camera-controls-spacer"></div>
                        <button class="camera-btn camera-capture" type="button" id="captureBtn" title="Rasmga olish" aria-label="Rasmga olish">
                            <div class="inner-circle"></div>
                        </button>
                        <button class="camera-icon-btn camera-switch" id="switchCameraBtn" type="button" title="Orqa kameraga o'tish" aria-label="Orqa kameraga o'tish">
                            <i class="fas fa-sync-alt" aria-hidden="true"></i>
                            <span class="camera-switch-label" id="switchCameraLabel">Orqa</span>
                        </button>
                    </div>
                </div>

                <div id="cameraPreviewView" class="camera-preview-view" style="display:none;">
                    <div class="camera-preview-title">Rasm tayyor</div>
                    <img id="cameraPreviewImg" alt="Olingan rasm" />
                    <div class="camera-preview-actions">
                        <button class="camera-preview-btn camera-retake" type="button" id="retakeBtn">
                            <i class="fas fa-redo"></i> Qayta olish
                        </button>
                        <button class="camera-preview-btn camera-use" type="button" id="usePhotoBtn">
                            <i class="fas fa-check"></i> Rasmni ishlatish
                        </button>
                    </div>
                </div>

                <canvas id="cameraCanvas" style="display:none;"></canvas>
                <div id="avatarUploadStatus" class="avatar-status"></div>
            </div>
        `;

        document.body.appendChild(modal);

        const oldCamStyles = document.getElementById('cameraMaskStyles');
        if (oldCamStyles) oldCamStyles.remove();
        if (!document.getElementById('cameraFullscreenStyles')) {
            const style = document.createElement('style');
            style.id = 'cameraFullscreenStyles';
            style.textContent = `
                /* ===== Kamera: to'liq ekran ===== */
                #avatarUploadModal.camera-fullscreen { padding: 0 !important; background: #000 !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
                #avatarUploadModal.camera-fullscreen .avatar-modal-content { width: 100vw !important; height: 100dvh !important; max-width: none !important; max-height: none !important; border-radius: 0 !important; border: 0 !important; padding: 0 !important; background: #000 !important; overflow: hidden !important; box-shadow: none !important; }
                #avatarUploadModal.camera-fullscreen .avatar-modal-header,
                #avatarUploadModal.camera-fullscreen .avatar-preview,
                #avatarUploadModal.camera-fullscreen .avatar-methods { display: none !important; }
                #avatarUploadModal.camera-fullscreen .avatar-status { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(150px + env(safe-area-inset-bottom, 0px)); z-index: 30; max-width: 90vw; background: rgba(0,0,0,0.55) !important; color: #fff !important; border: 1px solid rgba(255,255,255,0.25) !important; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }
                .camera-view { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100dvh !important; margin: 0 !important; border: 0 !important; border-radius: 0 !important; background: #000; overflow: hidden; z-index: 20; }
                .camera-view video { position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important; max-height: none !important; object-fit: cover !important; transform: scaleX(-1); }
                .camera-view::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 130px; background: linear-gradient(to bottom, rgba(0,0,0,0.55), transparent); pointer-events: none; z-index: 3; }
                .camera-view::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 220px; background: linear-gradient(to top, rgba(0,0,0,0.65), transparent); pointer-events: none; z-index: 3; }
                .camera-mask-overlay { position: absolute; inset: 0; pointer-events: none; display: flex; align-items: center; justify-content: center; padding-bottom: 110px; box-sizing: border-box; background: transparent !important; z-index: 4; }
                .camera-circle-guide { width: min(74vw, 54dvh, 430px); aspect-ratio: 1 / 1; height: auto; border-radius: 50%; box-shadow: 0 0 0 9999px rgba(0,0,0,0.45); border: 2.5px dashed rgba(74,222,128,0.95); box-sizing: border-box; animation: pulseGuide 2.4s infinite; }
                @keyframes pulseGuide { 0%, 100% { border-color: rgba(74,222,128,0.95); } 50% { border-color: rgba(74,222,128,0.55); } }
                .camera-topbar { position: absolute; top: 0; left: 0; right: 0; z-index: 10; display: flex; align-items: center; justify-content: space-between; padding: calc(16px + env(safe-area-inset-top, 0px)) 20px 0; box-sizing: border-box; }
                .camera-title { color: #fff; font-size: 1rem; font-weight: 600; text-shadow: 0 1px 6px rgba(0,0,0,0.7); }
                .camera-topbar-spacer { width: 48px; height: 48px; }
                .camera-icon-btn { width: 48px; height: 48px; border-radius: 50%; background: rgba(255,255,255,0.14); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.28); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 1.05rem; cursor: pointer; padding: 0; transition: background 0.2s ease, transform 0.15s ease; -webkit-tap-highlight-color: transparent; }
                .camera-icon-btn:hover { background: rgba(255,255,255,0.24); }
                .camera-icon-btn:active { transform: scale(0.92); }
                .camera-hint-text { position: absolute; bottom: calc(152px + env(safe-area-inset-bottom, 0px)); left: 50%; transform: translateX(-50%); z-index: 6; pointer-events: none; color: #fff; font-size: 0.88rem; font-weight: 500; text-align: center; white-space: nowrap; max-width: 92vw; padding: 8px 18px; border-radius: 999px; background: rgba(0,0,0,0.45); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }
                .camera-controls { position: absolute !important; bottom: calc(30px + env(safe-area-inset-bottom, 0px)) !important; left: 0; right: 0; z-index: 10 !important; display: grid !important; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 0 30px; box-sizing: border-box; }
                .camera-controls-spacer { width: 56px; height: 56px; }
                .camera-switch { position: static !important; justify-self: end; width: 64px; height: 64px; font-size: 1.15rem; visibility: visible !important; opacity: 1 !important; display: flex !important; flex-direction: column; gap: 2px; } .camera-switch-label { font-size: 0.62rem; line-height: 1; font-weight: 700; letter-spacing: 0.02em; } .camera-switch:disabled { opacity: 0.65 !important; cursor: wait; } .camera-switch.switching i { animation: cameraSwitchSpin 0.7s linear infinite; } @keyframes cameraSwitchSpin { to { transform: rotate(360deg); } }
                .camera-capture { width: 80px !important; height: 80px !important; background: transparent !important; border: 4px solid #fff !important; border-radius: 50%; display: flex; align-items: center; justify-content: center; padding: 0; cursor: pointer; box-shadow: 0 4px 18px rgba(0,0,0,0.35); box-sizing: border-box; transition: transform 0.12s ease; -webkit-tap-highlight-color: transparent; }
                .camera-capture .inner-circle { width: 62px; height: 62px; background: #fff; border-radius: 50%; transition: transform 0.12s ease, background 0.12s ease; }
                .camera-capture:hover .inner-circle { background: #f0f0f0; }
                .camera-capture:active { transform: scale(0.94); }
                .camera-capture:active .inner-circle { transform: scale(0.88); background: #d4d4d8; }
                /* ===== Olingan rasm: to'liq ekran preview ===== */
                .camera-preview-view { position: fixed; inset: 0; width: 100vw; height: 100dvh; background: #000; z-index: 25; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 28px; padding: calc(20px + env(safe-area-inset-top, 0px)) 20px calc(30px + env(safe-area-inset-bottom, 0px)); box-sizing: border-box; }
                .camera-preview-title { color: #fff; font-size: 1.05rem; font-weight: 600; }
                .camera-preview-view img { width: min(82vw, 56dvh, 420px); aspect-ratio: 1 / 1; object-fit: cover; border-radius: 50%; border: 3px solid rgba(255,255,255,0.85); box-shadow: 0 12px 44px rgba(0,0,0,0.6); background: #111; }
                .camera-preview-actions { display: flex; gap: 14px; flex-wrap: wrap; justify-content: center; }
                .camera-preview-btn { display: inline-flex; align-items: center; gap: 8px; padding: 14px 26px; border-radius: 999px; font-size: 0.95rem; font-weight: 600; font-family: inherit; cursor: pointer; transition: background 0.2s ease, transform 0.15s ease; -webkit-tap-highlight-color: transparent; }
                .camera-preview-btn:active { transform: scale(0.96); }
                .camera-retake { background: rgba(255,255,255,0.14); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.3); color: #fff; }
                .camera-retake:hover { background: rgba(255,255,255,0.24); }
                .camera-use { background: #fff; border: 1px solid #fff; color: #111; }
                .camera-use:hover { background: #e8e8ec; }
                @media (max-width: 480px) {
                    .camera-hint-text { font-size: 0.82rem; bottom: calc(144px + env(safe-area-inset-bottom, 0px)); }
                    .camera-capture { width: 74px !important; height: 74px !important; }
                    .camera-capture .inner-circle { width: 56px; height: 56px; }
                    .camera-switch { width: 58px; height: 58px; } .camera-controls-spacer { width: 50px; height: 50px; }
                    .camera-preview-actions { width: 100%; }
                    .camera-preview-btn { flex: 1; justify-content: center; padding: 14px 10px; }
                }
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
        document.getElementById('retakeBtn').addEventListener('click', () => this.retakePhoto());
        document.getElementById('usePhotoBtn').addEventListener('click', () => this.usePhoto());
    },

    // ------------------------------------------------------------
    // KAMERA
    // ------------------------------------------------------------
    _enterFullscreen() {
        const modal = document.getElementById('avatarUploadModal');
        if (!modal) return;
        modal.classList.add('camera-fullscreen');
        // Haqiqiy to'liq ekran (brauzer ruxsat bersa); bo'lmasa CSS 100dvh qoladi
        try {
            if (modal.requestFullscreen && !document.fullscreenElement) {
                const pr = modal.requestFullscreen();
                if (pr && pr.catch) pr.catch(() => {});
            }
        } catch (e) {}
    },

    _exitFullscreen() {
        const modal = document.getElementById('avatarUploadModal');
        if (modal) modal.classList.remove('camera-fullscreen');
        try {
            if (document.fullscreenElement && document.exitFullscreen) {
                const pr = document.exitFullscreen();
                if (pr && pr.catch) pr.catch(() => {});
            }
        } catch (e) {}
    },

    _cameraLabelFacing(device) {
        const label = String((device && device.label) || '').toLowerCase();
        if (/back|rear|environment|orqa|задн|основн/.test(label)) return 'environment';
        if (/front|user|selfie|old|передн|фронт/.test(label)) return 'user';
        return null;
    },

    _updateCameraUi() {
        const video = document.getElementById('cameraVideo');
        if (video) video.style.transform = this.facingMode === 'user' ? 'scaleX(-1)' : 'none';

        const btn = document.getElementById('switchCameraBtn');
        const label = document.getElementById('switchCameraLabel');
        const targetText = this.facingMode === 'user' ? 'Orqa' : 'Old';
        if (btn) {
            btn.style.visibility = 'visible';
            btn.style.opacity = '1';
            btn.title = targetText + ' kameraga o\'tish';
            btn.setAttribute('aria-label', targetText + ' kameraga o\'tish');
        }
        if (label) label.textContent = targetText;
    },

    _rememberStream(stream, fallbackFacing) {
        const track = stream && stream.getVideoTracks ? stream.getVideoTracks()[0] : null;
        const settings = track && track.getSettings ? track.getSettings() : {};
        this.currentDeviceId = settings.deviceId || this.currentDeviceId || null;
        const device = this.availableCameras.find(d => d.deviceId && d.deviceId === this.currentDeviceId);
        this.facingMode = settings.facingMode || this._cameraLabelFacing(device) || fallbackFacing || this.facingMode || 'user';
        this._updateCameraUi();
        return settings;
    },

    async _attachStream(stream, fallbackFacing) {
        const video = document.getElementById('cameraVideo');
        this.currentStream = stream;
        if (video) {
            video.srcObject = stream;
            await new Promise((resolve) => {
                let done = false;
                const finish = () => { if (!done) { done = true; resolve(); } };
                video.onloadedmetadata = finish;
                setTimeout(finish, 1200);
            });
            try { await video.play(); } catch (e) {}
        }
        await this.loadAvailableCameras();
        this._rememberStream(stream, fallbackFacing);
    },

    _showCameraStatus(message, type) {
        this.showStatus(message, type || 'loading');
        clearTimeout(this._cameraStatusTimer);
        this._cameraStatusTimer = setTimeout(() => {
            const el = document.getElementById('avatarUploadStatus');
            if (el && el.textContent === message) { el.className = 'avatar-status'; el.textContent = ''; }
        }, 2200);
    },

    async openCamera() {
        this._enterFullscreen();
        try {
            const video = document.getElementById('cameraVideo');
            const cameraView = document.getElementById('cameraView');
            const methods = document.getElementById('avatarMethods');

            if (!video || !cameraView) { this._exitFullscreen(); return; }
            if (methods) methods.style.display = 'none';
            const previewView = document.getElementById('cameraPreviewView');
            if (previewView) previewView.style.display = 'none';
            cameraView.style.display = 'block';
            this._updateCameraUi();

            const constraints = this.currentDeviceId
                ? { deviceId: { exact: this.currentDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
                : { facingMode: { ideal: this.facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } };
            let stream;
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: constraints, audio: false });
            } catch (e) {
                // Saqlangan deviceId endi mavjud bo'lmasa, old kameradan qayta ochamiz
                this.currentDeviceId = null;
                this.facingMode = 'user';
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 720 } },
                    audio: false
                });
            }
            // Ruxsatdan keyin enumerateDevices haqiqiy kameralar ro'yxatini beradi
            await this._attachStream(stream, this.facingMode);
        } catch (error) {
            const cameraView = document.getElementById('cameraView');
            const methods = document.getElementById('avatarMethods');
            if (cameraView) cameraView.style.display = 'none';
            if (methods) methods.style.display = 'grid';
            this._exitFullscreen();
            this.showStatus('Kameraga ruxsat berilmadi yoki xatolik!', 'error');
        }
    },

    async loadAvailableCameras() {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const seen = new Set();
            this.availableCameras = devices.filter(d => {
                if (d.kind !== 'videoinput' || !d.deviceId || seen.has(d.deviceId)) return false;
                seen.add(d.deviceId);
                return true;
            });
        } catch (e) { this.availableCameras = []; }
        return this.availableCameras;
    },

    async switchCamera() {
        if (this._switchingCamera || !this.currentStream) return;
        const btn = document.getElementById('switchCameraBtn');
        this._switchingCamera = true;
        if (btn) { btn.disabled = true; btn.classList.add('switching'); }

        const oldFacing = this.facingMode;
        const oldDeviceId = this.currentDeviceId;
        const targetFacing = oldFacing === 'user' ? 'environment' : 'user';

        try {
            await this.loadAvailableCameras();
            if (this.availableCameras.length <= 1) {
                this._showCameraStatus('Faqat bitta kamera topildi', 'error');
                return;
            }

            const currentIndex = this.availableCameras.findIndex(d => d.deviceId === oldDeviceId);
            const ordered = [];
            const addDevice = (d) => { if (d && d.deviceId !== oldDeviceId && !ordered.some(x => x.deviceId === d.deviceId)) ordered.push(d); };
            // Avval nomi bo'yicha qarama-qarshi kamera, keyin ro'yxat bo'yicha keyingisi
            this.availableCameras.filter(d => this._cameraLabelFacing(d) === targetFacing).forEach(addDevice);
            for (let i = 1; i <= this.availableCameras.length; i++) {
                addDevice(this.availableCameras[(Math.max(currentIndex, 0) + i) % this.availableCameras.length]);
            }

            const attempts = [];
            ordered.forEach(d => attempts.push({
                video: { deviceId: { exact: d.deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } },
                facing: this._cameraLabelFacing(d) || targetFacing,
                deviceId: d.deviceId
            }));
            attempts.push({ video: { facingMode: { exact: targetFacing }, width: { ideal: 1280 }, height: { ideal: 720 } }, facing: targetFacing });
            attempts.push({ video: { facingMode: { ideal: targetFacing }, width: { ideal: 1280 }, height: { ideal: 720 } }, facing: targetFacing });

            // Ko'p telefonlarda yangi kamera eski oqim to'xtamaguncha ochilmaydi
            this.currentStream.getTracks().forEach(t => t.stop());
            this.currentStream = null;

            let lastError = null;
            for (const attempt of attempts) {
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({ video: attempt.video, audio: false });
                    const track = stream.getVideoTracks()[0];
                    const settings = track && track.getSettings ? track.getSettings() : {};
                    const actualDeviceId = settings.deviceId || attempt.deviceId || null;
                    const actualFacing = settings.facingMode || attempt.facing;
                    // Brauzer facingMode ni e'tiborsiz qoldirib o'sha kamerani qaytarsa, keyingi usulni sinaymiz
                    if ((oldDeviceId && actualDeviceId === oldDeviceId) ||
                        (!oldDeviceId && settings.facingMode && settings.facingMode === oldFacing)) {
                        stream.getTracks().forEach(t => t.stop());
                        continue;
                    }
                    this.currentDeviceId = actualDeviceId;
                    this.facingMode = actualFacing;
                    await this._attachStream(stream, attempt.facing);
                    this._showCameraStatus(targetFacing === 'environment' ? '📷 Orqa kamera' : '📷 Old kamera', 'loading');
                    return;
                } catch (e) { lastError = e; }
            }

            // Hech biri ishlamasa, eski kamerani qayta ochib oqimni saqlaymiz
            const restoreConstraints = oldDeviceId
                ? { deviceId: { exact: oldDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
                : { facingMode: { ideal: oldFacing }, width: { ideal: 1280 }, height: { ideal: 720 } };
            try {
                const restored = await navigator.mediaDevices.getUserMedia({ video: restoreConstraints, audio: false });
                this.currentDeviceId = oldDeviceId;
                this.facingMode = oldFacing;
                await this._attachStream(restored, oldFacing);
            } catch (e) {
                const restored = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                await this._attachStream(restored, oldFacing);
            }
            this._showCameraStatus('Faqat bitta kamera topildi', 'error');
        } catch (error) {
            this._showCameraStatus('Kamerani almashtirib bo\'lmadi', 'error');
        } finally {
            this._switchingCamera = false;
            if (btn) { btn.disabled = false; btn.classList.remove('switching'); }
            this._updateCameraUi();
        }
    },

    stopCamera() {
        if (this.currentStream) { this.currentStream.getTracks().forEach(t => t.stop()); this.currentStream = null; }
        const video = document.getElementById('cameraVideo');
        if (video) video.srcObject = null;
        const cameraView = document.getElementById('cameraView');
        if (cameraView) cameraView.style.display = 'none';
    },

    closeCamera() {
        this.stopCamera();
        this.pendingFile = null;
        const previewView = document.getElementById('cameraPreviewView');
        if (previewView) previewView.style.display = 'none';
        const methods = document.getElementById('avatarMethods');
        if (methods) methods.style.display = 'grid';
        this._exitFullscreen();
        const statusEl = document.getElementById('avatarUploadStatus');
        if (statusEl) { statusEl.className = 'avatar-status'; statusEl.textContent = ''; }
    },

    close() {
        this.stopCamera();
        this.pendingFile = null;
        this._exitFullscreen();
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

            if (this.facingMode === 'user') {
                tempCtx.translate(tempCanvas.width, 0);
                tempCtx.scale(-1, 1);
            }
            tempCtx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);

            const size = Math.min(tempCanvas.width, tempCanvas.height);
            const startX = (tempCanvas.width - size) / 2;
            const startY = (tempCanvas.height - size) / 2;

            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(tempCanvas, startX, startY, size, size, 0, 0, size, size);

            const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
            this.stopCamera();

            canvas.toBlob((blob) => {
                if (!blob) { this.showStatus('Rasmga olishda xatolik!', 'error'); return; }
                this.pendingFile = new File([blob], 'avatar_' + Date.now() + '.jpg', { type: 'image/jpeg' });
                const previewImg = document.getElementById('cameraPreviewImg');
                const previewView = document.getElementById('cameraPreviewView');
                if (previewImg) previewImg.src = dataUrl;
                if (previewView) previewView.style.display = 'flex';
            }, 'image/jpeg', 0.9);

        } catch (error) { this.showStatus('Rasmga olishda xatolik!', 'error'); }
    },

    retakePhoto() {
        this.pendingFile = null;
        const previewView = document.getElementById('cameraPreviewView');
        if (previewView) previewView.style.display = 'none';
        this.openCamera();
    },

    async usePhoto() {
        const file = this.pendingFile;
        if (!file) return;
        this.pendingFile = null;
        const previewView = document.getElementById('cameraPreviewView');
        if (previewView) previewView.style.display = 'none';
        const methods = document.getElementById('avatarMethods');
        if (methods) methods.style.display = 'grid';
        this._exitFullscreen();
        this._setPreview(file, false);
        if (this.currentCallback) { this.currentCallback(file); this.close(); }
        else { await this.handleFile(file); }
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
