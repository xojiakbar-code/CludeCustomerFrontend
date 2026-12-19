/* b227: Yangi yil qori — yengil canvas effekti, barcha panellarda.
   pointer-events:none, sahifa ochiq bo'lmasa to'xtaydi, tugma bilan o'chiriladi. */
(function () {
    'use strict';
    if (window.__cludeSnow) return;
    window.__cludeSnow = true;

    var KEY = 'cludecrm-snow';
    var enabled = true;
    try {
        var saved = localStorage.getItem(KEY);
        if (saved === 'off') enabled = false;
        else if (saved === null && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) enabled = false;
    } catch (e) {}

    var style = document.createElement('style');
    style.textContent =
        '#cludeSnowCanvas{position:fixed;inset:0;width:100vw;height:100dvh;pointer-events:none;z-index:9990}' +
        '#cludeSnowToggle{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));width:36px;height:36px;border-radius:50%;border:1px solid rgba(128,128,128,.35);background:rgba(20,20,20,.55);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:9991;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);padding:0;opacity:.75;transition:opacity .2s,background .2s}' +
        '#cludeSnowToggle:hover{opacity:1;background:rgba(20,20,20,.8)}' +
        '#cludeSnowToggle svg{width:19px;height:19px;pointer-events:none}' +
        '#cludeSnowToggle.off{opacity:.45}' +
        '@media(max-width:640px){#cludeSnowToggle{width:32px;height:32px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px))}}';
    document.head.appendChild(style);

    var canvas = document.createElement('canvas');
    canvas.id = 'cludeSnowCanvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');

    var btn = document.createElement('button');
    btn.id = 'cludeSnowToggle';
    btn.type = 'button';
    btn.title = 'Qor';
    btn.setAttribute('aria-label', 'Qor effektini yoqish/o‘chirish');
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v20M4 6l16 12M20 6L4 18M12 2l-2 3M12 2l2 3M12 22l-2-3M12 22l2-3M4 6l3.6.4M4 6l.4 3.6M20 18l-3.6-.4M20 18l-.4-3.6M20 6l-3.6.4M20 6l-.4 3.6M4 18l3.6-.4M4 18l.4-3.6"/></svg>';
    document.body.appendChild(btn);

    var W = 0, H = 0, flakes = [], raf = 0, last = 0;
    function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        W = window.innerWidth; H = window.innerHeight;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var count = Math.max(28, Math.min(90, Math.round(W * H / 22000)));
        while (flakes.length < count) flakes.push(spawn(true));
        flakes.length = count;
    }
    function spawn(anywhere) {
        return {
            x: Math.random() * W,
            y: anywhere ? Math.random() * H : -6,
            r: 1 + Math.random() * 2.4,
            vy: 22 + Math.random() * 42,
            sway: Math.random() * Math.PI * 2,
            swaySpeed: 0.5 + Math.random() * 1.1,
            alpha: 0.35 + Math.random() * 0.6
        };
    }
    function frame(t) {
        if (!enabled || document.hidden) { raf = 0; return; }
        var dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
        last = t;
        ctx.clearRect(0, 0, W, H);
        var dark = document.documentElement.getAttribute('data-theme') !== 'light';
        ctx.fillStyle = dark ? '#ffffff' : '#9db8cc';
        for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i];
            f.y += f.vy * dt;
            f.sway += f.swaySpeed * dt;
            f.x += Math.sin(f.sway) * 14 * dt;
            if (f.y > H + 6) flakes[i] = f = spawn(false);
            if (f.x < -6) f.x = W + 6; else if (f.x > W + 6) f.x = -6;
            ctx.globalAlpha = f.alpha;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        raf = requestAnimationFrame(frame);
    }
    function start() {
        canvas.style.display = enabled ? '' : 'none';
        btn.classList.toggle('off', !enabled);
        if (enabled && !raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
    }
    btn.addEventListener('click', function () {
        enabled = !enabled;
        try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch (e) {}
        start();
    });
    document.addEventListener('visibilitychange', start);
    var resizeTimer = 0;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 150);
    });
    resize();
    start();
})();
