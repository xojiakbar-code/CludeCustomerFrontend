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
    facingMode: 'environment',
    currentDeviceId: null,
    mainBackDeviceId: null,
    mainFrontDeviceId: null,
    _mainIdsLoaded: false,
    _switchingCamera: false,
    pendingFile: null,
    availableCameras: [],
    _objectUrls: [],

    ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v'],
    ACCEPT: 'image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm,video/quicktime,video/x-m4v,.mov,.m4v',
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
                jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif',
                gif: 'image/gif', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', m4v: 'video/x-m4v'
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
            return { ok: false, error: 'Faqat rasm (JPEG, PNG, WEBP, AVIF, GIF) yoki video (MP4, WEBM, MOV, M4V) yuklash mumkin!' };
        }
        if (file.size === 0) return { ok: false, error: 'Fayl bo\'sh!' };
        if (file.size > this.MAX_SIZE) {
            return { ok: false, error: 'Fayl hajmi 5 MB dan oshmasligi kerak! (Sizniki: ' + (file.size / 1024 / 1024).toFixed(1) + ' MB)' };
        }

        const probe = t.startsWith('video/') ? await this._probeVideo(file) : await this._probeImage(file);
        if (!probe.ok && t !== 'video/quicktime' && t !== 'video/x-m4v') return probe;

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
        this.facingMode = 'environment';
        this.currentDeviceId = null;
        this._buildModal(currentAvatar);
    },

    openForNew(entity, callback) {
        this.currentEntity = entity;
        this.currentId = null;
        this.currentCallback = callback;
        this.facingMode = 'environment';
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
                    <h3><i class="fas fa-camera"></i> ${this.currentEntity === 'logo' ? "Logoni o'zgartirish" : "Profil rasmini o'zgartirish"}</h3>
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
                        <button class="camera-icon-btn camera-switch" id="switchCameraBtn" type="button" title="Old kameraga o'tish" aria-label="Old kameraga o'tish">
                            <i class="fas fa-sync-alt" aria-hidden="true"></i>
                            <span class="camera-switch-label" id="switchCameraLabel">Old</span>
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
                .camera-view video { position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important; max-height: none !important; object-fit: cover !important; transform: none; }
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
        if (/facing front|front|user|selfie|orqa emas|old kamera|передн|фронт/.test(label)) return 'user';
        if (/facing back|back|rear|environment|orqa|задн/.test(label)) return 'environment';
        // Android: camera2 0 = asosiy orqa, camera2 1 = old, 2+ = qo'shimcha linzalar
        const m = label.match(/camera2?\s*(\d+)/);
        if (m) {
            if (m[1] === '0') return 'environment';
            if (m[1] === '1') return 'user';
            return 'environment';
        }
        return null;
    },

    // Ko'p kamerali telefonda ASOSIY linzani tanlash (ultra/tele/macro/depth emas).
    // Native kamera ilovasi ishlatadigan asosiy orqa/old kamera kerak:
    // yordamchi linza tasvirni gorizontal siljitib/teskari qilib ko'rsatishi mumkin.
    _scoreCamera(device, targetFacing, index) {
        const label = String((device && device.label) || '').toLowerCase();
        if (!label) return -999;
        const facing = this._cameraLabelFacing(device);
        if (facing && facing !== targetFacing) return -1000;

        let score = 0;
        if (facing === targetFacing) score += 40;

        // Yordamchi linzalar — kuchli jarima
        if (/ultra[\s-]?wide|ultrawide|super[\s-]?wide/.test(label)) score -= 140;
        if (/telephoto|tele\b|periscope|zoom/.test(label)) score -= 130;
        if (/macro/.test(label)) score -= 130;
        if (/depth|true\s?depth|tof|lidar/.test(label)) score -= 160;
        if (/\bir\b|infrared|face\s?id/.test(label)) score -= 160;
        if (/mono(chrome)?\b|auxiliary|\baux\b|secondary/.test(label)) score -= 100;

        // Asosiy linza belgilari
        if (/\bmain\b|primary|asosiy|основн/.test(label)) score += 60;
        if (/dual|triple/.test(label)) score += 35; // iPhone mantiqiy asosiy kamera
        if (/\bwide\b/.test(label) && !/ultra|super/.test(label)) score += 25;
        if (/standard|normal/.test(label)) score += 20;
        if (targetFacing === 'user' && /selfie/.test(label)) score += 20;

        // Android camera2 tartibi: 0 = asosiy orqa, 1 = old, 2+ = yordamchi
        const m = label.match(/camera2?\s*(\d+)/);
        if (m) {
            const idx = parseInt(m[1], 10);
            if (targetFacing === 'environment') {
                if (idx === 0) score += 90;
                else if (idx === 1) score -= 60;
                else score -= 80 + (idx - 2) * 10;
            } else {
                if (idx === 1) score += 90;
                else if (idx === 0) score -= 60;
                else score -= 80 + (idx - 2) * 10;
            }
        }
        score -= (index || 0); // teng bo'lsa ro'yxatdagi birinchisi
        return score;
    },

    _pickMainCamera(devices, targetFacing) {
        const list = (devices || []).filter(d => d && d.deviceId && d.label);
        if (!list.length) return null;
        let best = null;
        let bestScore = -Infinity;
        list.forEach((d, i) => {
            const sc = this._scoreCamera(d, targetFacing, i);
            if (sc > bestScore) { bestScore = sc; best = d; }
        });
        return bestScore > -500 ? best : null;
    },

    _loadMainCameraIds() {
        if (this._mainIdsLoaded) return;
        this._mainIdsLoaded = true;
        try {
            this.mainBackDeviceId = localStorage.getItem('cludeMainBackCameraId') || null;
            this.mainFrontDeviceId = localStorage.getItem('cludeMainFrontCameraId') || null;
        } catch (e) {}
    },

    _setMainCameraId(facing, deviceId) {
        if (!deviceId) return;
        if (facing === 'environment') this.mainBackDeviceId = deviceId;
        else this.mainFrontDeviceId = deviceId;
        try {
            localStorage.setItem(facing === 'environment' ? 'cludeMainBackCameraId' : 'cludeMainFrontCameraId', deviceId);
        } catch (e) {}
    },

    _mainDeviceIdFor(facing) {
        this._loadMainCameraIds();
        return facing === 'environment' ? this.mainBackDeviceId : this.mainFrontDeviceId;
    },

    // Ro'yxatdan ikkala asosiy kamerani ham aniqlab eslab qolamiz
    _learnMainCameras(devices) {
        this._loadMainCameraIds();
        const ids = new Set((devices || []).map(d => d.deviceId));
        ['environment', 'user'].forEach((facing) => {
            const pick = this._pickMainCamera(devices, facing);
            if (pick) this._setMainCameraId(facing, pick.deviceId);
            else {
                const stored = this._mainDeviceIdFor(facing);
                if (stored && ids.size && !ids.has(stored)) {
                    if (facing === 'environment') this.mainBackDeviceId = null;
                    else this.mainFrontDeviceId = null;
                }
            }
        });
    },

    _updateCameraUi() {
        const video = document.getElementById('cameraVideo');
        // Oyna effekti FAQAT old kamerada; orqa kamerada tasvir tabiiy bo'lishi kerak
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

    _streamInfo(stream) {
        const track = stream && stream.getVideoTracks ? stream.getVideoTracks()[0] : null;
        const settings = track && track.getSettings ? track.getSettings() : {};
        const device = this.availableCameras.find(d => d.deviceId && d.deviceId === settings.deviceId);
        return {
            deviceId: settings.deviceId || null,
            facing: settings.facingMode || this._cameraLabelFacing(device) || null
        };
    },

    _rememberStream(stream, fallbackFacing) {
        const info = this._streamInfo(stream);
        this.currentDeviceId = info.deviceId || this.currentDeviceId || null;
        this.facingMode = info.facing || fallbackFacing || this.facingMode || 'environment';
        // Faqat asosiy linza bo'lsa eslab qolamiz (yordamchi linza asosiy deb yozilmasin)
        const pick = this._pickMainCamera(this.availableCameras, this.facingMode);
        if (pick && pick.deviceId === this.currentDeviceId) this._setMainCameraId(this.facingMode, pick.deviceId);
        this._updateCameraUi();
        return info;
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
        this._learnMainCameras(this.availableCameras);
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

    _videoConstraints(extra) {
        return Object.assign({ width: { ideal: 1280 }, height: { ideal: 720 } }, extra || {});
    },

    // Berilgan tomonning ASOSIY kamerasini ochadi (yordamchi linzaga tushib qolmaydi).
    // Avval eslab qolingan asosiy deviceId, bo'lmasa ruxsat olib ro'yxatdan tanlaydi.
    async _openMainCamera(targetFacing) {
        const knownId = this._mainDeviceIdFor(targetFacing);
        if (knownId) {
            try {
                return await navigator.mediaDevices.getUserMedia({
                    video: this._videoConstraints({ deviceId: { exact: knownId } }), audio: false
                });
            } catch (e) {
                if (targetFacing === 'environment') this.mainBackDeviceId = null;
                else this.mainFrontDeviceId = null;
            }
        }

        // Birinchi ochish: facingMode bilan ruxsat olamiz, keyin ro'yxatdan asosiy linzani topamiz
        let stream = await navigator.mediaDevices.getUserMedia({
            video: this._videoConstraints({ facingMode: { ideal: targetFacing } }), audio: false
        });
        await this.loadAvailableCameras();
        this._learnMainCameras(this.availableCameras);

        const mainId = this._mainDeviceIdFor(targetFacing);
        const info = this._streamInfo(stream);
        if (mainId && info.deviceId && mainId !== info.deviceId) {
            // Brauzer yordamchi linzani ochgan — asosiyga o'tamiz
            stream.getTracks().forEach(t => t.stop());
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: this._videoConstraints({ deviceId: { exact: mainId } }), audio: false
                });
            } catch (e) {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: this._videoConstraints({ facingMode: { ideal: targetFacing } }), audio: false
                });
            }
        }
        return stream;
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

            // Standart: asosiy ORQA kamera (qayta olishda joriy tomon saqlanadi)
            const targetFacing = this.facingMode || 'environment';
            const stream = await this._openMainCamera(targetFacing);
            await this._attachStream(stream, targetFacing);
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

    // Faqat asosiy orqa <-> asosiy old orasida almashadi, yordamchi linzalarni aylanmaydi
    async switchCamera() {
        if (this._switchingCamera || !this.currentStream) return;
        const btn = document.getElementById('switchCameraBtn');
        this._switchingCamera = true;
        if (btn) { btn.disabled = true; btn.classList.add('switching'); }

        const oldFacing = this.facingMode;
        const oldDeviceId = this.currentDeviceId;
        const targetFacing = oldFacing === 'user' ? 'environment' : 'user';

        const restore = async () => {
            let restored = null;
            if (oldDeviceId) {
                try {
                    restored = await navigator.mediaDevices.getUserMedia({
                        video: this._videoConstraints({ deviceId: { exact: oldDeviceId } }), audio: false
                    });
                } catch (e) {}
            }
            if (!restored) {
                try { restored = await this._openMainCamera(oldFacing); }
                catch (e) { restored = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); }
            }
            this.facingMode = oldFacing;
            await this._attachStream(restored, oldFacing);
        };

        try {
            await this.loadAvailableCameras();
            this._learnMainCameras(this.availableCameras);
            if (this.availableCameras.length <= 1) {
                this._showCameraStatus('Faqat bitta kamera topildi', 'error');
                return;
            }

            // Ko'p telefonlarda yangi kamera eski oqim to'xtamaguncha ochilmaydi
            this.currentStream.getTracks().forEach(t => t.stop());
            this.currentStream = null;

            let stream = null;
            try {
                stream = await this._openMainCamera(targetFacing);
            } catch (e) { stream = null; }

            if (stream) {
                const info = this._streamInfo(stream);
                const sameDevice = oldDeviceId && info.deviceId === oldDeviceId;
                const wrongFacing = info.facing && info.facing !== targetFacing;
                if (sameDevice || wrongFacing) {
                    stream.getTracks().forEach(t => t.stop());
                    stream = null;
                }
            }

            if (!stream) {
                await restore();
                this._showCameraStatus(targetFacing === 'user' ? 'Old kamera topilmadi' : 'Orqa kamera topilmadi', 'error');
                return;
            }

            this.facingMode = targetFacing;
            await this._attachStream(stream, targetFacing);
            this._showCameraStatus(targetFacing === 'environment' ? '📷 Orqa kamera' : '📷 Old kamera', 'loading');
        } catch (error) {
            try { if (!this.currentStream) await restore(); } catch (e) {}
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

        // Xodim/o'qituvchi/o'quvchi profilida ham avval doira kesish modali ochiladi
        if (this.needsCrop(file) && window.AvatarMedia && typeof AvatarMedia.crop === 'function') {
            this.showStatus('Rasmni doira ichiga moslang', 'loading');
            AvatarMedia.crop(file, async (cropped) => {
                this._setPreview(cropped, false);
                await this.uploadFile(cropped);
            });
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

            const data = await new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                xhr.open('POST', window.__API_BASE_URL__ + endpoint);
                xhr.setRequestHeader('Authorization', 'Bearer ' + token);
                xhr.upload.onprogress = (ev) => {
                    if (ev.lengthComputable && statusEl) {
                        const pct = Math.round(ev.loaded / ev.total * 100);
                        statusEl.textContent = '⏳ Yuklanmoqda... ' + pct + '%';
                        statusEl.className = 'avatar-status loading';
                    }
                };
                xhr.onload = () => { try { resolve(JSON.parse(xhr.responseText)); } catch (e) { reject(e); } };
                xhr.onerror = () => reject(new Error('network'));
                xhr.send(formData);
            });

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
