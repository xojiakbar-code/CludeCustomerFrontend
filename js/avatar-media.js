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
    crop(file, callback) {
        if (file.type.startsWith('video/') || file.type === 'image/gif' || /\.(mp4|webm|mov|m4v|gif)$/i.test(file.name || '')) {
            callback(file);
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const cropperModal = document.createElement('div');
            cropperModal.className = 'modal show';
            cropperModal.style.zIndex = '99999';
            cropperModal.innerHTML = `
                <div class="modal-content" style="max-width: 500px; padding: 20px;">
                    <div class="modal-header">
                        <h3><i class="fas fa-crop-alt"></i> Rasmni moslashtirish</h3>
                        <button type="button" class="modal-close" id="closeCropper">×</button>
                    </div>
                    
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 12px;">
                        Rasmni sudrab yoki pastdagi slayder orqali kattalashtirib, <b>doira ichidagi</b> qismini tanlang.
                    </p>

                    <div style="background: #000; border-radius: 8px; overflow: hidden; margin-bottom: 16px; height: 350px; display: flex; align-items: center; justify-content: center;">
                        <img id="imageToCrop" src="${e.target.result}" style="max-width: 100%; max-height: 100%; display: block;" />
                    </div>
                    
                    <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px; padding: 0 10px;">
                        <i class="fas fa-search-minus" style="color: var(--text-muted);"></i>
                        <input type="range" id="zoomSlider" min="0.1" max="3" step="0.01" value="1" 
                               style="flex: 1; accent-color: var(--text-primary); cursor: pointer;" />
                        <i class="fas fa-search-plus" style="color: var(--text-muted);"></i>
                    </div>

                    <div class="modal-footer" style="display: flex; gap: 10px; justify-content: flex-end; border-top: none;">
                        <button type="button" class="btn-secondary" id="cancelCrop" style="width: auto; padding: 8px 20px;">Bekor qilish</button>
                        <button type="button" class="btn-primary" id="saveCrop" style="width: auto; padding: 8px 20px;"><i class="fas fa-check"></i> Tasdiqlash</button>
                    </div>
                </div>
            `;
            document.body.appendChild(cropperModal);

            const image = document.getElementById('imageToCrop');
            
            const cropper = new Cropper(image, {
                aspectRatio: 1,
                viewMode: 1,
                dragMode: 'move',
                autoCropArea: 0.8,
                restore: false,
                guides: false,
                center: false,
                highlight: false,
                cropBoxMovable: false,
                cropBoxResizable: false,
                toggleDragModeOnDblclick: false,
                background: false,
                ready() {
                    const zoomSlider = document.getElementById('zoomSlider');
                    if (zoomSlider) zoomSlider.value = cropper.imageData.ratio;
                },
                zoom(event) {
                    const zoomSlider = document.getElementById('zoomSlider');
                    if (zoomSlider) zoomSlider.value = event.detail.ratio;
                }
            });

            const zoomSlider = document.getElementById('zoomSlider');
            zoomSlider.addEventListener('input', (ev) => {
                cropper.zoomTo(parseFloat(ev.target.value));
            });

            const closeModal = () => {
                cropper.destroy();
                cropperModal.remove();
            };

            document.getElementById('closeCropper').addEventListener('click', closeModal);
            document.getElementById('cancelCrop').addEventListener('click', closeModal);

            document.getElementById('saveCrop').addEventListener('click', () => {
                const canvas = cropper.getCroppedCanvas({
                    width: 400,
                    height: 400,
                });

                canvas.toBlob((blob) => {
                    const croppedFile = new File([blob], file.name, { type: 'image/jpeg' });
                    closeModal();
                    callback(croppedFile);
                }, 'image/jpeg', 0.9);
            });
        };
        reader.readAsDataURL(file);
    },

    // ⭐ 5. TO'LIQ JARAYON: Tekshirish -> Kesish -> Preview
    async processFile(file, previewElementId, callback) {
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
        });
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
