/* b229: Snowhush kloni — qor karta/oyna/tugma tepasida uyum bo'lib to'planadi, qirov (frost) bilan; pastda ham o'sadi.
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
    var surfaces = [], surfaceTimer = 0;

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

    function collectSurfaces() {
        var els = document.querySelectorAll('.modal-content,.modal-dialog,.login-card,.auth-card,.card,.stat-card,.sidebar,.topbar,.header,header,.panel,.table-card,.schedule-card');
        var smallEls = document.querySelectorAll('button,.btn,input,select,textarea');
        els = Array.prototype.slice.call(els).concat(Array.prototype.slice.call(smallEls));
        var found = [];
        for (var i = 0; i < els.length && found.length < 90; i++) {
            var el = els[i];
            if (el.closest && el.closest('#cludeSnowCanvas')) continue;
            var r = el.getBoundingClientRect();
            if (r.width < 64 || r.height < 26 || r.bottom < 10 || r.top > H - 10 || r.right < 0 || r.left > W) continue;
            var st = window.getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) continue;
            var dup = false;
            for (var j = 0; j < found.length; j++) {
                var q = found[j];
                if (Math.abs(q.x - r.left) < 3 && Math.abs(q.y - r.top) < 3 && Math.abs(q.w - r.width) < 6) { dup = true; break; }
            }
            if (dup) continue;
            var key = Math.round(r.left) + ':' + Math.round(r.top) + ':' + Math.round(r.width);
            var old = null;
            for (var k = 0; k < surfaces.length; k++) if (surfaces[k].key === key) { old = surfaces[k]; break; }
            found.push({ key: key, x: r.left, y: r.top, w: r.width, h: r.height,
                small: r.height < 52 || r.width < 150,
                seed: old ? old.seed : Math.random() * 100,
                amount: old ? old.amount : 0.55 + Math.random() * 0.2 });
        }
        surfaces = found;
    }
    function scheduleSurfaces() {
        clearTimeout(surfaceTimer);
        surfaceTimer = setTimeout(collectSurfaces, 120);
    }
    function capHeight(su) { return (su.small ? 4.5 : 8) * su.amount; }
    function drawCaps(dark, dt) {
        for (var i = 0; i < surfaces.length; i++) {
            var su = surfaces[i];
            su.amount = Math.min(1, su.amount + dt * 0.004);
            var cap = capHeight(su), x0 = su.x + 2, x1 = su.x + su.w - 2, y = su.y;
            if (x1 - x0 < 20) continue;
            /* qirov: yuqori ichki qismda yengil muzlash */
            var frost = ctx.createLinearGradient(0, y, 0, y + Math.min(22, su.h * 0.4));
            frost.addColorStop(0, dark ? 'rgba(220,240,255,.16)' : 'rgba(255,255,255,.35)');
            frost.addColorStop(1, 'rgba(220,240,255,0)');
            ctx.fillStyle = frost;
            ctx.fillRect(x0 + 3, y + 1, x1 - x0 - 6, Math.min(22, su.h * 0.4));
            /* qor uyumi: to'lqinli yuqori qirra, pastga ozgina osiladi */
            ctx.beginPath();
            ctx.moveTo(x0, y + 2.5);
            var steps = Math.max(4, Math.round((x1 - x0) / 46));
            for (var n = 0; n <= steps; n++) {
                var px = x0 + (x1 - x0) * n / steps;
                var wave = Math.sin(su.seed + n * 1.7) * cap * 0.28 + Math.sin(su.seed * 2 + n * 3.1) * cap * 0.14;
                var edge = Math.min(1, Math.min(n, steps - n) / 1.2 + 0.25);
                var py = y - cap * edge + wave * edge;
                if (n === 0) ctx.lineTo(px, py);
                else {
                    var mx = x0 + (x1 - x0) * (n - 0.5) / steps;
                    ctx.quadraticCurveTo(mx, py - cap * 0.35, px, py);
                }
            }
            ctx.lineTo(x1, y + 2.5);
            /* osilib turgan tomchilar / muz nayzalari */
            var drips = Math.max(1, Math.round((x1 - x0) / 130));
            for (var d = drips; d >= 1; d--) {
                var dx = x0 + (x1 - x0) * d / (drips + 1) + Math.sin(su.seed + d * 7) * 8;
                ctx.lineTo(dx + 3, y + 2.5);
                ctx.lineTo(dx, y + 2.5 + 3 + ((su.seed + d * 13) % 4));
                ctx.lineTo(dx - 3, y + 2.5);
            }
            ctx.lineTo(x0, y + 2.5);
            ctx.closePath();
            var grad = ctx.createLinearGradient(0, y - cap - 3, 0, y + 5);
            grad.addColorStop(0, 'rgba(255,255,255,.98)');
            grad.addColorStop(0.7, dark ? 'rgba(240,248,255,.94)' : 'rgba(232,244,252,.96)');
            grad.addColorStop(1, dark ? 'rgba(205,228,245,.88)' : 'rgba(190,216,236,.92)');
            ctx.fillStyle = grad;
            ctx.shadowColor = dark ? 'rgba(255,255,255,.28)' : 'rgba(120,160,190,.30)';
            ctx.shadowBlur = 4;
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }
    function hitSurface(f, prevY) {
        for (var i = 0; i < surfaces.length; i++) {
            var su = surfaces[i], top = su.y - capHeight(su);
            if (f.x >= su.x + 3 && f.x <= su.x + su.w - 3 && prevY + f.r < top + 2 && f.y + f.r >= top) {
                su.amount = Math.min(1, su.amount + 0.012);
                return true;
            }
        }
        return false;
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
        scheduleSurfaces();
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
            if (ground[g] > 3) ground[g] = Math.max(3, ground[g] - 0.010 * dt);
        }
        drawGround(dark);
        drawCaps(dark, dt);
        ctx.fillStyle = dark ? '#ffffff' : '#9db8cc';
        for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i];
            var prevY = f.y;
            f.y += f.vy * dt;
            f.sway += f.swaySpeed * dt;
            f.x += Math.sin(f.sway) * 14 * dt;
            if (f.x < -6) f.x = W + 6; else if (f.x > W + 6) f.x = -6;
            if (hitSurface(f, prevY)) { flakes[i] = f = spawn(false); continue; }
            if (f.y + f.r >= H - groundAt(f.x)) {
                addSnow(f.x, 0.35 + f.r * 0.20);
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
    window.addEventListener('scroll', scheduleSurfaces, { passive: true, capture: true });
    if (window.MutationObserver) new MutationObserver(scheduleSurfaces).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    setInterval(collectSurfaces, 1500);
    resize();
    collectSurfaces();
    start();
})();
