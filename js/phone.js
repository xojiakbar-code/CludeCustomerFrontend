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
        /* F tugmasi: xarita fullscreen yoqish/o'chirish (yozuv maydonlarida ishlamaydi) */
        if ((e.key === 'f' || e.key === 'F') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
            var t = e.target;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
            e.preventDefault();
            toggle();
        }
    });
})();

/* b103: profile MapLibre attribution starts collapsed to (i) like main map;
   MapLibre auto-expands compact attribution on wide maps — undo that once,
   the (i) button still expands/collapses on tap. */
(function () {
    'use strict';
    function collapse(el) {
        if (el.dataset.attrInit) return;
        el.dataset.attrInit = '1';
        el.classList.remove('maplibregl-compact-show');
    }
    function scan() {
        document.querySelectorAll('.maplibregl-ctrl-attrib.maplibregl-compact').forEach(collapse);
    }
    scan();
    if (window.MutationObserver) {
        new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) { if (ms[i].addedNodes.length) { scan(); return; } } }).observe(document.documentElement, { childList: true, subtree: true });
    }
})();

/* b232: Yangi yil qori (js/snow.js) — barcha sahifalarda, xarita ham */
(function () {
    'use strict';
    /* Mavsum tugagach qor o'zi o'chadi (2027-01-15 dan keyin yuklanmaydi) */
    if (Date.now() > new Date('2027-01-15T23:59:59+05:00').getTime()) return;
    if (document.querySelector('script[src*="js/snow.js"]')) return;
    var s = document.createElement('script');
    s.src = 'js/snow.js?v=20261219b232';
    s.defer = true;
    document.body.appendChild(s);
})();
