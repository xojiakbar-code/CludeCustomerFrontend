/* b228: Yangi yil qori — avtomatik, tugmasiz; pastda yengil to'planadi (Snowhush uslubi).
   pointer-events:none, sahifa ochiq bo'lmasa to'xtaydi. */
(function () {
    'use strict';
    if (window.__cludeSnow) return;
    window.__cludeSnow = true;

    var style = document.createElement('style');
    style.textContent =
        '#cludeSnowCanvas{position:fixed;inset:0;width:100vw;height:100dvh;pointer-events:none;z-index:9990}';
    document.head.appendChild(style);

    var canvas = document.createElement('canvas');
    canvas.id = 'cludeSnowCanvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');

    var W = 0, H = 0, flakes = [], raf = 0, last = 0;
    var STEP = 4, ground = [], maxGround = 22;

    function groundAt(x) {
        if (!ground.length) return 0;
        var i = Math.max(0, Math.min(ground.length - 1, Math.round(x / STEP)));
        return ground[i];
    }
    function addSnow(x, amount) {
        var c = Math.round(x / STEP);
        for (var d = -3; d <= 3; d++) {
            var i = c + d;
            if (i < 0 || i >= ground.length) continue;
            var falloff = 1 - Math.abs(d) / 4;
            ground[i] = Math.min(maxGround, ground[i] + amount * falloff);
        }
    }
    function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        var oldGround = ground, oldW = W;
        W = window.innerWidth; H = window.innerHeight;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        maxGround = W <= 640 ? 16 : 24;
        var cols = Math.ceil(W / STEP) + 1;
        ground = new Array(cols);
        for (var i = 0; i < cols; i++) {
            if (oldGround.length && oldW) {
                var oi = Math.min(oldGround.length - 1, Math.round(i * STEP / oldW * (oldGround.length - 1)));
                ground[i] = Math.min(maxGround, oldGround[oi]);
            } else {
                /* boshlang'ich yengil uyumlar — darhol ko'rinadi */
                ground[i] = 4 + Math.sin(i / 18) * 1.6 + Math.sin(i / 47 + 1.3) * 1.8;
            }
        }
        var count = Math.max(28, Math.min(90, Math.round(W * H / 22000)));
        while (flakes.length < count) flakes.push(spawn(true));
        flakes.length = count;
    }
    function spawn(anywhere) {
        return {
            x: Math.random() * W,
            y: anywhere ? Math.random() * Math.max(1, H - 30) : -6,
            r: 1 + Math.random() * 2.4,
            vy: 22 + Math.random() * 42,
            sway: Math.random() * Math.PI * 2,
            swaySpeed: 0.5 + Math.random() * 1.1,
            alpha: 0.35 + Math.random() * 0.6
        };
    }
    function drawGround(dark) {
        if (!ground.length) return;
        ctx.beginPath();
        ctx.moveTo(-STEP, H + 2);
        for (var i = 0; i < ground.length; i++) {
            var x = i * STEP, y = H - ground[i];
            if (i === 0) ctx.lineTo(x, y);
            else {
                var px = (i - 1) * STEP, py = H - ground[i - 1];
                ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
            }
        }
        ctx.lineTo(W + STEP, H - ground[ground.length - 1]);
        ctx.lineTo(W + STEP, H + 2);
        ctx.closePath();
        var grad = ctx.createLinearGradient(0, H - maxGround - 6, 0, H);
        if (dark) {
            grad.addColorStop(0, 'rgba(255,255,255,.92)');
            grad.addColorStop(1, 'rgba(226,238,248,.82)');
        } else {
            grad.addColorStop(0, 'rgba(255,255,255,.96)');
            grad.addColorStop(1, 'rgba(198,219,235,.9)');
        }
        ctx.fillStyle = grad;
        ctx.shadowColor = dark ? 'rgba(255,255,255,.35)' : 'rgba(120,160,190,.35)';
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;
    }
    function frame(t) {
        if (document.hidden) { raf = 0; return; }
        var dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
        last = t;
        ctx.clearRect(0, 0, W, H);
        var dark = document.documentElement.getAttribute('data-theme') !== 'light';
        /* juda sekin erish — uyum cheksiz o'smaydi */
        for (var g = 0; g < ground.length; g++) {
            if (ground[g] > 3) ground[g] = Math.max(3, ground[g] - 0.018 * dt);
        }
        drawGround(dark);
        ctx.fillStyle = dark ? '#ffffff' : '#9db8cc';
        for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i];
            f.y += f.vy * dt;
            f.sway += f.swaySpeed * dt;
            f.x += Math.sin(f.sway) * 14 * dt;
            if (f.x < -6) f.x = W + 6; else if (f.x > W + 6) f.x = -6;
            if (f.y + f.r >= H - groundAt(f.x)) {
                addSnow(f.x, 0.05 + f.r * 0.035);
                flakes[i] = f = spawn(false);
                continue;
            }
            ctx.globalAlpha = f.alpha;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        raf = requestAnimationFrame(frame);
    }
    function start() {
        if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
    }
    document.addEventListener('visibilitychange', start);
    var resizeTimer = 0;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 150);
    });
    resize();
    start();
})();
