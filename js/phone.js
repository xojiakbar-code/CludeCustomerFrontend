/* b100: map fullscreen on phones — native Fullscreen API when it works,
   CSS pseudo-fullscreen fallback (iOS / rejected request). Capture phase so
   the older map.js toggle does not double-fire. */
(function () {
    'use strict';
    var wrap = document.getElementById('mapWrap');
    if (!wrap) return;
    wrap.setAttribute('data-no-ptr', '');

    function pseudoOn() {
        wrap.classList.add('map-pseudo-fs');
        document.body.classList.add('map-fs-open');
        setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 60);
    }
    function pseudoOff() {
        wrap.classList.remove('map-pseudo-fs');
        document.body.classList.remove('map-fs-open');
        setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 60);
    }
    function toggle() {
        if (wrap.classList.contains('map-pseudo-fs')) { pseudoOff(); return; }
        if (document.fullscreenElement) { document.exitFullscreen(); return; }
        if (wrap.requestFullscreen) {
            try {
                var p = wrap.requestFullscreen();
                if (p && p.catch) p.catch(pseudoOn);
                /* some mobile browsers silently no-op: verify shortly after */
                setTimeout(function () {
                    if (!document.fullscreenElement && !wrap.classList.contains('map-pseudo-fs')) pseudoOn();
                }, 350);
            } catch (e) { pseudoOn(); }
        } else {
            pseudoOn();
        }
    }
    document.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('#mapFullscreenBtn,#mapFullscreenExit')) {
            e.preventDefault();
            e.stopPropagation();
            toggle();
        }
    }, true);
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && wrap.classList.contains('map-pseudo-fs')) pseudoOff();
    });
})();
