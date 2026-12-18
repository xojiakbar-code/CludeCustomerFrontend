// ============================================================
// AVATAR MEDIA - RASM, GIF VA VIDEOLAR BILAN ISHLASH
// ⭐ Barcha sahifalar uchun yagona modul
// ⭐ TUZATILDI: Video va GIF'larning cheksiz aylanishi (Loop) 100% kafolatlandi
// ============================================================

const AvatarMedia = {
    ALLOWED_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v'],
    MAX_SIZE: 5 * 1024 * 1024, // 5 MB
    MAX_VIDEO_DURATION: 20.5,  // 20 sekund (+ kichik tolerantlik)

    // ⭐ YANGI: Video URL ekanligini tekshirish
    isVideoUrl(url) {
        if (!url) return false;
        return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(String(url).trim());
    },

    // ⭐ YANGI: GIF URL ekanligini tekshirish
    isGifUrl(url) {
        if (!url) return false;
        return /\.gif(\?|#|$)/i.test(String(url).trim());
    },

    // ⭐ 1. FAYLNI TEKSHIRISH
    validate(file) {
        if (!file) return { valid: false, error: 'Fayl tanlanmadi!' };
        
        const ext = String(file.name || '').split('.').pop().toLowerCase();
        const extOk = ['jpg','jpeg','png','webp','avif','gif','mp4','webm','mov','m4v'].includes(ext);
        if (!this.ALLOWED_TYPES.includes(file.type) && !extOk) {
            return { valid: false, error: 'Faqat rasm (JPEG, PNG, WEBP, AVIF, GIF) va video (MP4, WEBM, MOV, M4V) yuklash mumkin!' };
        }
        
        if (file.size > this.MAX_SIZE) {
            return { valid: false, error: 'Fayl hajmi 5 MB dan oshmasligi kerak!' };
        }
        
        return { valid: true };
    },

    // ⭐ 2. VIDEONI DAVOMIYLIGINI TEKSHIRISH (Promise orqali)
    checkVideoDuration(file) {
        return new Promise((resolve) => {
            if (!file.type.startsWith('video/') && !/\.(mp4|webm|mov|m4v)$/i.test(file.name || '')) {
                resolve({ valid: true });
                return;
            }

            const video = document.createElement('video');
            video.preload = 'metadata';
            
            video.onloadedmetadata = () => {
                window.URL.revokeObjectURL(video.src);
                if (video.duration > this.MAX_VIDEO_DURATION) {
                    resolve({ valid: false, error: 'Video maksimal 20 sekund bo\'lishi kerak!' });
                } else {
                    resolve({ valid: true });
                }
            };
            
            video.onerror = () => {
                // MOV/M4V ni brauzer o'qiy olmasa server davomiylikni tekshiradi
                if (/\.(mov|m4v)$/i.test(file.name || '') || file.type === 'video/quicktime' || file.type === 'video/x-m4v') resolve({ valid: true });
                else resolve({ valid: false, error: 'Videoni o\'qib bo\'lmadi! Fayl buzilgan bo\'lishi mumkin.' });
            };
            
            video.src = URL.createObjectURL(file);
        });
    },

    // ⭐ 3. PREVIEW KO'RSATISH (Rasm, GIF, Video)
    preview(elementId, file) {
        const previewEl = document.getElementById(elementId);
        if (!previewEl) return;

        if (file.type.startsWith('video/')) {
            const url = URL.createObjectURL(file);
            previewEl.innerHTML = `<video src="${url}" autoplay loop muted playsinline preload="auto" class="media-loop-video" data-media-loop="video" style="width:100%;height:100%;object-fit:cover;"></video>`;
            const video = previewEl.querySelector('video');
            if (video && window.MediaLoop) MediaLoop.setupVideo(video);
        } else if (file.type === 'image/gif') {
            const url = URL.createObjectURL(file);
            previewEl.innerHTML = `<img src="${url}" class="media-loop-gif" data-media-loop="gif" data-gif-src="${url}" style="width:100%;height:100%;object-fit:cover;">`;
            const img = previewEl.querySelector('img');
            if (img && window.MediaLoop) MediaLoop.setupGif(img);
        } else {
            const reader = new FileReader();
            reader.onload = (ev) => {
                previewEl.innerHTML = `<img src="${ev.target.result}" style="width:100%;height:100%;object-fit:cover;">`;
            };
            reader.readAsDataURL(file);
        }
    },

    // ⭐ 4. RASMNI DOIRA SHAKLIDA KESISH (Cropper.js)
    // Modal o'z uslubi bilan chiqadi — sahifada .modal CSS bo'lmasa ham ishlaydi.
    _ensureCropper() {
        if (typeof Cropper !== 'undefined') return Promise.resolve(true);
        if (this._cropperLoading) return this._cropperLoading;
        this._cropperLoading = new Promise((resolve) => {
            const css = document.createElement('link');
            css.rel = 'stylesheet';
            css.href = 'https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.1/cropper.min.css';
            document.head.appendChild(css);
            const js = document.createElement('script');
            js.src = 'https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.1/cropper.min.js';
            js.onload = () => resolve(typeof Cropper !== 'undefined');
            js.onerror = () => resolve(false);
            document.head.appendChild(js);
            setTimeout(() => resolve(typeof Cropper !== 'undefined'), 8000);
        });
        return this._cropperLoading;
    },

    _injectCropStyles() {
        if (document.getElementById('avatarCropStyles')) return;
        const st = document.createElement('style');
        st.id = 'avatarCropStyles';
        st.textContent = `
          .avatar-crop-overlay{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box}
          .avatar-crop-card{background:var(--card-bg,var(--bg-secondary,#1c1c1e));color:var(--text-primary,#fff);width:100%;max-width:500px;border-radius:16px;padding:20px;box-sizing:border-box;max-height:calc(100dvh - 32px);overflow:auto}
          .avatar-crop-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
          .avatar-crop-head h3{margin:0;font-size:1.05rem}
          .avatar-crop-close{background:none;border:0;color:inherit;font-size:1.6rem;line-height:1;cursor:pointer;padding:4px 8px}
          .avatar-crop-hint{font-size:.85rem;opacity:.75;margin:0 0 12px}
          .avatar-crop-stage{position:relative;background:#000;border-radius:12px;overflow:hidden;height:min(350px,55dvh);display:flex;align-items:center;justify-content:center}
          .avatar-crop-stage img{max-width:100%;max-height:100%;display:block}
          .avatar-crop-loading{position:absolute;inset:0;display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:center;color:#fff;background:rgba(0,0,0,.55);z-index:5;font-size:.9rem}
          .avatar-crop-spinner{width:38px;height:38px;border-radius:50%;border:4px solid rgba(255,255,255,.3);border-top-color:#fff;animation:avatarCropSpin .8s linear infinite}
          @keyframes avatarCropSpin{to{transform:rotate(360deg)}}
          .avatar-crop-zoom{display:flex;align-items:center;gap:12px;margin:16px 4px}
          .avatar-crop-zoom input{flex:1;accent-color:var(--text-primary,#fff);cursor:pointer}
          .avatar-crop-actions{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}
          .avatar-crop-actions button{width:auto;padding:10px 22px;border-radius:10px;cursor:pointer;font-family:inherit;font-weight:600}
          .avatar-crop-actions button:disabled{opacity:.6;cursor:wait}
          .avatar-crop-overlay .cropper-view-box,.avatar-crop-overlay .cropper-face{border-radius:50%!important}
          .avatar-crop-overlay.crop-rounded .cropper-view-box,.avatar-crop-overlay.crop-rounded .cropper-face{border-radius:14px!important}
          .avatar-crop-overlay .cropper-view-box{outline:none!important;box-shadow:0 0 0 2px #fff,0 0 0 9999em rgba(0,0,0,.6)!important}
          .avatar-crop-overlay .cropper-modal{opacity:1!important;background-color:transparent!important}
          .avatar-crop-overlay .cropper-line,.avatar-crop-overlay .cropper-point{display:none!important}
          @media(max-width:480px){.avatar-crop-actions button{flex:1}}
        `;
        document.head.appendChild(st);
    },

    async crop(file, callback, options) {
        options = options || {};
        if (!file || file.type.startsWith('video/') || file.type === 'image/gif' || /\.(mp4|webm|mov|m4v|gif)$/i.test(file.name || '')) {
            callback(file);
            return;
        }
        this._injectCropStyles();
        document.querySelectorAll('.avatar-crop-overlay').forEach(el => el.remove());
        const modal = document.createElement('div');
        modal.className = 'avatar-crop-overlay' + (options.shape === 'rounded' ? ' crop-rounded' : '');
        modal.innerHTML = `
            <div class="avatar-crop-card" role="dialog" aria-modal="true">
                <div class="avatar-crop-head">
                    <h3><i class="fas fa-crop-alt"></i> ${options.title || 'Rasmni moslashtirish'}</h3>
                    <button type="button" class="avatar-crop-close" data-act="close" aria-label="Yopish">×</button>
                </div>
                <p class="avatar-crop-hint">${options.hint || 'Rasmni sudrab, kattalashtirib <b>yuzni doira ichiga</b> moslang. Doiradan tashqarisi kesib tashlanadi.'}</p>
                <div class="avatar-crop-stage">
                    <img alt="Kesiladigan rasm" />
                    <div class="avatar-crop-loading"><div class="avatar-crop-spinner"></div><span>Yuklanmoqda...</span></div>
                </div>
                <div class="avatar-crop-zoom">
                    <i class="fas fa-search-minus"></i>
                    <input type="range" min="0.1" max="3" step="0.01" value="1" aria-label="Kattalashtirish" />
                    <i class="fas fa-search-plus"></i>
                </div>
                <div class="avatar-crop-actions">
                    <button type="button" class="btn-secondary" data-act="cancel">Bekor qilish</button>
                    <button type="button" class="btn-primary" data-act="save" disabled><i class="fas fa-check"></i> Tasdiqlash</button>
                </div>
            </div>`;
        document.body.appendChild(modal);
        const image = modal.querySelector('img');
        const loading = modal.querySelector('.avatar-crop-loading');
        const saveBtn = modal.querySelector('[data-act="save"]');
        const zoomSlider = modal.querySelector('input[type="range"]');
        let cropper = null, closed = false;
        const closeModal = () => {
            if (closed) return; closed = true;
            if (cropper) { try { cropper.destroy(); } catch (e) {} }
            modal.remove();
        };
        modal.querySelector('[data-act="close"]').addEventListener('click', closeModal);
        modal.querySelector('[data-act="cancel"]').addEventListener('click', closeModal);
        modal.addEventListener('click', (ev) => { if (ev.target === modal) closeModal(); });

        const ok = await this._ensureCropper();
        if (closed) return;
        if (!ok) {
            closeModal();
            if (typeof showError === 'function') showError('Kesish vositasi yuklanmadi, internetni tekshirib qayta urining!');
            return;
        }
        const reader = new FileReader();
        reader.onerror = () => { closeModal(); if (typeof showError === 'function') showError('Rasmni o\'qib bo\'lmadi!'); };
        reader.onload = () => {
            if (closed) return;
            image.onload = () => {
                if (closed) return;
                cropper = new Cropper(image, {
                    aspectRatio: 1, viewMode: 1, dragMode: 'move', autoCropArea: 0.85,
                    restore: false, guides: false, center: false, highlight: false,
                    cropBoxMovable: false, cropBoxResizable: false,
                    toggleDragModeOnDblclick: false, background: false,
                    ready() {
                        loading.style.display = 'none';
                        saveBtn.disabled = false;
                        if (cropper.imageData) zoomSlider.value = cropper.imageData.ratio;
                    },
                    zoom(event) { zoomSlider.value = event.detail.ratio; }
                });
            };
            image.onerror = () => { closeModal(); if (typeof showError === 'function') showError('Bu fayl haqiqiy rasm emas!'); };
            image.src = reader.result;
        };
        reader.readAsDataURL(file);

        zoomSlider.addEventListener('input', (ev) => { if (cropper) cropper.zoomTo(parseFloat(ev.target.value)); });
        saveBtn.addEventListener('click', () => {
            if (!cropper) return;
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Tayyorlanmoqda...';
            const outSize = options.outputSize || 400;
            const canvas = cropper.getCroppedCanvas({ width: outSize, height: outSize });
            if (!canvas) { saveBtn.disabled = false; return; }
            canvas.toBlob((blob) => {
                if (!blob) { saveBtn.disabled = false; saveBtn.innerHTML = '<i class="fas fa-check"></i> Tasdiqlash'; return; }
                // Logo: PNG (shaffoflik saqlanadi), profil: JPEG
                const isPng = options.format === 'png';
                const name = String(file.name || 'avatar.jpg').replace(/\.[^.]+$/, '') + (isPng ? '.png' : '.jpg');
                const croppedFile = new File([blob], name, { type: isPng ? 'image/png' : 'image/jpeg' });
                closeModal();
                callback(croppedFile);
            }, options.format === 'png' ? 'image/png' : 'image/jpeg', 0.9);
        });
    },

    // ⭐ 5. TO'LIQ JARAYON: Tekshirish -> Kesish -> Preview
    async processFile(file, previewElementId, callback, options) {
        const check = this.validate(file);
        if (!check.valid) {
            if (typeof showError === 'function') showError(check.error);
            return;
        }

        if (file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(file.name || '')) {
            const durationCheck = await this.checkVideoDuration(file);
            if (!durationCheck.valid) {
                if (typeof showError === 'function') showError(durationCheck.error);
                return;
            }
        }

        this.crop(file, (processedFile) => {
            if (previewElementId) {
                this.preview(previewElementId, processedFile);
            }
            if (typeof callback === 'function') {
                callback(processedFile);
            }
        }, options);
    }
};

// ═══════════════════════════════════════════════════════════
// ⭐ MEDIA LOOP - VIDEO VA GIF'LARNI MAJBURAN CHEKSIZ AYLANTIRISH
// ═══════════════════════════════════════════════════════════
const MediaLoop = {
    // ═══ VIDEO SOZLASH ═══
    setupVideo(video) {
        if (!video) return;
        
        // Atributlarni majburiy o'rnatish
        video.loop = true;
        video.muted = true;
        video.setAttribute('loop', '');
        video.setAttribute('muted', '');
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        if (!video.getAttribute('preload')) video.setAttribute('preload', 'auto');
        
        // Agar allaqachon o'rnatilgan bo'lsa, qayta ishlamaymiz
        if (video._mediaLoopBound) return;
        video._mediaLoopBound = true;

        // ⭐ 1-usul: Tugashiga 0.1 sekund qolganda vaqtni 0 ga tushiramiz (mutlaqo uzilishsiz loop)
        video.addEventListener('timeupdate', function() {
            if (video.duration > 0 && video.currentTime >= video.duration - 0.1) {
                video.currentTime = 0;
                video.play().catch(()=>{});
            }
        });

        // ⭐ 2-usul: Agar tugab qolsa (zaxira usul)
        video.addEventListener('ended', function () {
            video.currentTime = 0;
            video.play().catch(()=>{});
        });

        // ⭐ 3-usul: To'xtab qolsa (pause bo'lsa), qayta boshlash
        video.addEventListener('pause', function () {
            if (!video.ended) {
                setTimeout(function () {
                    if (video.paused && !video.ended) {
                        video.play().catch(()=>{});
                    }
                }, 100);
            }
        });

        // ⭐ 4-usul: Brauzer tab almashganda video to'xtab qolmasligi uchun
        document.addEventListener('visibilitychange', function() {
            if (!document.hidden && video.paused) {
                video.play().catch(()=>{});
            }
        });

        // Darhol o'ynatishga urinish
        video.play().catch(()=>{});
    },

    // ═══ GIF SOZLASH ═══
    setupGif(img) {
        if (!img || img._gifLoopBound) return;
        img._gifLoopBound = true;

        // ⭐ TUZATILDI: Kengaytmadan qat'i nazar barcha rasmlarni majburan aylantiramiz
        let baseSrc = img.getAttribute('data-gif-src') || img.src;
        baseSrc = baseSrc.split('#')[0].split('?')[0]; 
        img.setAttribute('data-gif-src', baseSrc);

        // Har 2.5 sekundda rasmni yashirincha qayta yuklab, birinchi kadridan boshlaymiz
        const intervalId = setInterval(function () {
            if (!document.body.contains(img)) {
                clearInterval(intervalId);
                return;
            }
            
            // Rasm qimirlab ketmasligi uchun avval yuklab olamiz, keyin almashtiramiz
            const preloadImg = new Image();
            preloadImg.onload = function() {
                img.src = preloadImg.src;
            };
            preloadImg.src = baseSrc + '?t=' + Date.now();
        }, 2500); 
    },

    // ═══ KONTEYNERDAGI BARCHA MEDIA'NI SOZLASH ═══
    scan(container) {
        if (!container) container = document.body;
        if (!container || !container.querySelectorAll) return;

        // Barcha videolarni topib sozlaymiz
        container.querySelectorAll('video').forEach((video) => {
            this.setupVideo(video);
        });

        // Barcha rasmlarni (GIF ekanligini tekshirmasdan) sozlaymiz
        container.querySelectorAll('img').forEach((img) => {
            // Faqat avatar/logo uchun ishlatiladigan rasmlarni tanlaymiz
            if (img.closest('.brand-icon') || img.closest('.avatar-preview') || img.closest('.logo-preview') || img.closest('.brandLogoPreview')) {
                this.setupGif(img);
            }
        });
    },

    // ═══ GIF FAYLNI TAYYORLASH ═══
    async fixGifFile(file) {
        return file;
    }
};

// Global o'zgaruvchilarga biriktirish
window.AvatarMedia = AvatarMedia;
window.MediaLoop = MediaLoop;

// ⭐ Sahifa yuklanganda barcha mavjud media'larni sozlash
document.addEventListener('DOMContentLoaded', function () {
    try { 
        MediaLoop.scan(document.body); 
    } catch (e) {
        console.error('MediaLoop skanerlashda xatolik:', e);
    }
});

console.log('✅ avatar-media.js yuklandi (To\'liq va muammosiz loop versiyasi)');
