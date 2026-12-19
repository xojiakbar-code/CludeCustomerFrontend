/* b230: yengil Yangi yil qori — panellar tepasida yupqa uyum, scroll bilan real vaqtda harakatlanadi.
   Qor ustiga hover/bosilsa uyum tushib yo'qoladi, keyin sekin qayta to'planadi. */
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

    var W = 0, H = 0, flakes = [], chunks = [], raf = 0, last = 0;
    var STEP = 4, ground = [], maxGround = 12;
    var surfaceEls = [], surfaceTimer = 0, rects = [];
    var states = new WeakMap();
    var pointer = null;

    function stateFor(el) {
        var st = states.get(el);
        if (!st) {
            st = { seed: Math.random() * 100, amount: 0.3 + Math.random() * 0.15, regrowAt: 0 };
            states.set(el, st);
        }
        return st;
    }
    function groundAt(x) {
        if (!ground.length) return 0;
        var i = Math.max(0, Math.min(ground.length - 1, Math.round(x / STEP)));
        return ground[i];
    }
    function addSnow(x, amount) {
        var c = Math.round(x / STEP);
        for (var d = -2; d <= 2; d++) {
            var i = c + d;
            if (i < 0 || i >= ground.length) continue;
            ground[i] = Math.min(maxGround, ground[i] + amount * (1 - Math.abs(d) / 3));
        }
    }

    function collectSurfaces() {
        /* Faqat katta panellar/kartalar — har tugma/input ustida qor bo'lmaydi */
        var els = document.querySelectorAll('.modal-content,.modal-dialog,.login-card,.auth-card,.card,.stat-card,.sidebar,.topbar,.header,header,.panel,.table-card,.schedule-card');
        var found = [], seen = [];
        for (var i = 0; i < els.length && found.length < 70; i++) {
            var el = els[i];
            var r = el.getBoundingClientRect();
            if (r.width < 90 || r.height < 34) continue;
            var st = window.getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) continue;
            var dup = false;
            for (var j = 0; j < seen.length; j++) {
                var q = seen[j];
                if (Math.abs(q.left - r.left) < 8 && Math.abs(q.top - r.top) < 8 && Math.abs(q.width - r.width) < 16) { dup = true; break; }
            }
            if (dup) continue;
            seen.push(r);
            found.push(el);
            stateFor(el);
        }
        surfaceEls = found;
    }
    function scheduleSurfaces() {
        clearTimeout(surfaceTimer);
        surfaceTimer = setTimeout(collectSurfaces, 250);
    }
    /* Har kadrda jonli rect — scroll paytida qor panel bilan teng harakatlanadi */
    function liveRects() {
        var out = [];
        for (var i = 0; i < surfaceEls.length; i++) {
            var el = surfaceEls[i];
            if (!el.isConnected) continue;
            var r = el.getBoundingClientRect();
            if (r.width < 90 || r.height < 34 || r.bottom < -8 || r.top > H + 8 || r.right < 0 || r.left > W) continue;
            out.push({ el: el, x: r.left, y: r.top, w: r.width, h: r.height, st: stateFor(el) });
        }
        return out;
    }
    function capHeight(st) { return 5 * st.amount; }

    function knockOff(su) {
        var st = su.st;
        if (st.amount < 0.08) return;
        var n = Math.max(6, Math.min(22, Math.round(su.w / 22)));
        for (var i = 0; i < n; i++) {
            chunks.push({
                x: su.x + 6 + Math.random() * Math.max(1, su.w - 12),
                y: su.y - capHeight(st) + Math.random() * 3,
                vx: (Math.random() - 0.5) * 36,
                vy: 12 + Math.random() * 42,
                r: 1.2 + Math.random() * 2.6,
                alpha: 0.95
            });
        }
        st.amount = 0;
        st.regrowAt = performance.now() + 2500;
    }
    function pointerHit() {
        if (!pointer) return;
        for (var i = 0; i < rects.length; i++) {
            var su = rects[i], cap = capHeight(su.st);
            if (pointer.x >= su.x + 4 && pointer.x <= su.x + su.w - 4 &&
                pointer.y >= su.y - cap - 3 && pointer.y <= su.y + 4) {
                knockOff(su);
            }
        }
        pointer = null;
    }

    function drawCaps(dark, dt, now) {
        for (var i = 0; i < rects.length; i++) {
            var su = rects[i], st = su.st;
            /* Sekin to'planish: to'liq uyum ~2.5 daqiqada */
            if (now >= st.regrowAt) st.amount = Math.min(1, st.amount + dt * 0.006);
            if (st.amount < 0.04) continue;
            var cap = capHeight(st), x0 = su.x + 6, x1 = su.x + su.w - 6, y = su.y;
            if (x1 - x0 < 24) continue;
            /* Juda yengil qirov */
            var frostH = Math.min(10, su.h * 0.25);
            var frost = ctx.createLinearGradient(0, y, 0, y + frostH);
            frost.addColorStop(0, dark ? 'rgba(220,240,255,.07)' : 'rgba(255,255,255,.18)');
            frost.addColorStop(1, 'rgba(220,240,255,0)');
            ctx.fillStyle = frost;
            ctx.fillRect(x0 + 3, y + 1, x1 - x0 - 6, frostH);
            /* Yupqa to'lqinli uyum */
            ctx.beginPath();
            ctx.moveTo(x0, y + 1.5);
            var steps = Math.max(4, Math.round((x1 - x0) / 60));
            for (var n = 0; n <= steps; n++) {
                var px = x0 + (x1 - x0) * n / steps;
                var wave = Math.sin(st.seed + n * 1.7) * cap * 0.18;
                var edge = Math.min(1, Math.min(n, steps - n) / 1.2 + 0.2);
                var py = y - cap * edge + wave * edge;
                if (n === 0) ctx.lineTo(px, py);
                else {
                    var mx = x0 + (x1 - x0) * (n - 0.5) / steps;
                    ctx.quadraticCurveTo(mx, py - cap * 0.25, px, py);
                }
            }
            ctx.lineTo(x1, y + 1.5);
            ctx.closePath();
            var grad = ctx.createLinearGradient(0, y - cap - 2, 0, y + 3);
            grad.addColorStop(0, 'rgba(255,255,255,.96)');
            grad.addColorStop(1, dark ? 'rgba(215,233,247,.88)' : 'rgba(198,221,238,.9)');
            ctx.fillStyle = grad;
            ctx.shadowColor = dark ? 'rgba(255,255,255,.18)' : 'rgba(120,160,190,.22)';
            ctx.shadowBlur = 2;
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }
    function hitSurface(f, prevY) {
        for (var i = 0; i < rects.length; i++) {
            var su = rects[i], top = su.y - capHeight(su.st);
            if (f.x >= su.x + 6 && f.x <= su.x + su.w - 6 && prevY + f.r < top + 1 && f.y + f.r >= top) {
                su.st.amount = Math.min(1, su.st.amount + 0.002);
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
        maxGround = W <= 640 ? 10 : 13;
        var cols = Math.ceil(W / STEP) + 1;
        ground = new Array(cols);
        for (var i = 0; i < cols; i++) {
            if (oldGround.length && oldW) {
                var oi = Math.min(oldGround.length - 1, Math.round(i * STEP / oldW * (oldGround.length - 1)));
                ground[i] = Math.min(maxGround, oldGround[oi]);
            } else {
                ground[i] = 1.6 + Math.sin(i / 18) * 0.7 + Math.sin(i / 47 + 1.3) * 0.8;
            }
        }
        var count = Math.max(18, Math.min(52, Math.round(W * H / 38000)));
        while (flakes.length < count) flakes.push(spawn(true));
        flakes.length = count;
        scheduleSurfaces();
    }
    function spawn(anywhere) {
        return {
            x: Math.random() * W,
            y: anywhere ? Math.random() * Math.max(1, H - 30) : -6,
            r: 0.8 + Math.random() * 1.7,
            vy: 14 + Math.random() * 20,
            sway: Math.random() * Math.PI * 2,
            swaySpeed: 0.4 + Math.random() * 0.8,
            alpha: 0.3 + Math.random() * 0.55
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
        var grad = ctx.createLinearGradient(0, H - maxGround - 4, 0, H);
        grad.addColorStop(0, dark ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.94)');
        grad.addColorStop(1, dark ? 'rgba(226,238,248,.8)' : 'rgba(198,219,235,.88)');
        ctx.fillStyle = grad;
        ctx.fill();
    }
    function frame(t) {
        if (document.hidden) { raf = 0; return; }
        var dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
        last = t;
        ctx.clearRect(0, 0, W, H);
        var dark = document.documentElement.getAttribute('data-theme') !== 'light';
        rects = liveRects();
        pointerHit();
        for (var g = 0; g < ground.length; g++) {
            if (ground[g] > 1.2) ground[g] = Math.max(1.2, ground[g] - 0.006 * dt);
        }
        drawGround(dark);
        drawCaps(dark, dt, t);
        /* Tushgan qor bo'laklari */
        ctx.fillStyle = dark ? '#ffffff' : '#c7dcea';
        for (var c = chunks.length - 1; c >= 0; c--) {
            var ch = chunks[c];
            ch.vy += 300 * dt;
            ch.x += ch.vx * dt;
            ch.y += ch.vy * dt;
            ch.alpha -= dt * 0.9;
            if (ch.alpha <= 0 || ch.y > H + 8) { chunks.splice(c, 1); continue; }
            ctx.globalAlpha = Math.max(0, ch.alpha);
            ctx.beginPath();
            ctx.arc(ch.x, ch.y, ch.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = dark ? '#ffffff' : '#9db8cc';
        for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i];
            var prevY = f.y;
            f.y += f.vy * dt;
            f.sway += f.swaySpeed * dt;
            f.x += Math.sin(f.sway) * 10 * dt;
            if (f.x < -6) f.x = W + 6; else if (f.x > W + 6) f.x = -6;
            if (hitSurface(f, prevY)) { flakes[i] = f = spawn(false); continue; }
            if (f.y + f.r >= H - groundAt(f.x)) {
                addSnow(f.x, 0.10 + f.r * 0.05);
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
    /* Hover/bosish: qor ustiga tegilsa uyum tushadi (canvas pointer-events:none, tinglovchi windowda) */
    window.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'mouse' || e.pointerType === 'pen') pointer = { x: e.clientX, y: e.clientY };
    }, { passive: true });
    window.addEventListener('pointerdown', function (e) {
        pointer = { x: e.clientX, y: e.clientY };
    }, { passive: true });
    var resizeTimer = 0;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 150);
    });
    if (window.MutationObserver) new MutationObserver(scheduleSurfaces).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    setInterval(collectSurfaces, 2000);
    resize();
    collectSurfaces();
    start();
})();
