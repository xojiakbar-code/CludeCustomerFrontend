/* b232: chiroyli Yangi yil qori — faqat yog'adi, kartalar ustida to'planmaydi.
   Uch qatlam chuqurlik: uzoqdagi mayda xira, o'rtadagi, yaqindagi yirik yumshoq
   parchalar; ba'zilari kristall shaklida aylanadi va yaltiraydi. Pastda juda
   yengil yorug'lik chizig'i bor, uyum o'smaydi. */
(function () {
    'use strict';
    if (window.__cludeSnow) return;
    window.__cludeSnow = true;

    var style = document.createElement('style');
    style.textContent =
        '#cludeSnowCanvas{position:fixed;inset:0;width:100vw;height:100dvh;pointer-events:none;z-index:9990}@media print{#cludeSnowCanvas{display:none}}';
    document.head.appendChild(style);

    var canvas = document.createElement('canvas');
    canvas.id = 'cludeSnowCanvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');

    /* Nur uchun tayyor sprite — har kadrda gradient yaratilmaydi (telefon yengil ishlaydi) */
    function makeGlow(rgb) {
        var c = document.createElement('canvas'); c.width = c.height = 64;
        var g = c.getContext('2d');
        var grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, 'rgba(' + rgb + ',1)');
        grad.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
        return c;
    }
    var glowDark = makeGlow('255,255,255'), glowLight = makeGlow('160,195,220');

    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W = 0, H = 0, flakes = [], raf = 0, last = 0, elapsed = 0;

    function spawn(anywhere) {
        /* depth: 0 = uzoq (mayda, sekin, xira), 1 = yaqin (yirik, tezroq, yorqin) */
        var depth = Math.pow(Math.random(), 1.35);
        return {
            x: Math.random() * (W + 40) - 20,
            y: anywhere ? Math.random() * Math.max(1, H) : -8 - Math.random() * 24,
            depth: depth,
            r: 0.7 + depth * 2.3 + Math.random() * 0.5,
            vy: (11 + depth * 26) * (0.75 + Math.random() * 0.5),
            sway: Math.random() * Math.PI * 2,
            swaySpeed: 0.35 + Math.random() * 0.75,
            swayAmp: 5 + depth * 13,
            alpha: 0.22 + depth * 0.58,
            crystal: depth > 0.72 && Math.random() < 0.4,
            rot: Math.random() * Math.PI,
            rotSpeed: (Math.random() - 0.5) * 0.7,
            twinkle: Math.random() * Math.PI * 2,
            twinkleSpeed: 0.8 + Math.random() * 1.8
        };
    }

    function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        W = window.innerWidth; H = window.innerHeight;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var count = Math.round(W * H / 24000);
        count = Math.max(26, Math.min(W <= 640 ? 64 : 110, count));
        if (reduced) count = Math.round(count * 0.35);
        while (flakes.length < count) flakes.push(spawn(true));
        flakes.length = count;
    }

    function drawBottomGlow(dark) {
        /* Pastda juda yengil yorug'lik — uyum emas, o'smaydi */
        var h = 26;
        var grad = ctx.createLinearGradient(0, H - h, 0, H);
        grad.addColorStop(0, 'rgba(220,240,255,0)');
        grad.addColorStop(1, dark ? 'rgba(220,240,255,.10)' : 'rgba(170,200,225,.16)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, H - h, W, h);
        ctx.beginPath();
        for (var x = 0; x <= W; x += 14) {
            var y = H - 1.6 - Math.sin(x / 130 + 1.2) * 0.9 - Math.sin(x / 47) * 0.4;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = dark ? 'rgba(255,255,255,.20)' : 'rgba(150,185,210,.30)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
    }

    function drawCrystal(f, color, alpha) {
        var r = f.r * 2.1;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(0.7, f.r * 0.42);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (var i = 0; i < 6; i++) {
            var a = i * Math.PI / 3;
            var ex = Math.cos(a) * r, ey = Math.sin(a) * r;
            ctx.moveTo(0, 0);
            ctx.lineTo(ex, ey);
            /* kichik shoxchalar */
            var bx = Math.cos(a) * r * 0.58, by = Math.sin(a) * r * 0.58;
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(a - 0.7) * r * 0.34, by + Math.sin(a - 0.7) * r * 0.34);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(a + 0.7) * r * 0.34, by + Math.sin(a + 0.7) * r * 0.34);
        }
        ctx.stroke();
        ctx.restore();
    }

    function frame(t) {
        if (document.hidden) { raf = 0; return; }
        var dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
        last = t;
        elapsed += dt;
        ctx.clearRect(0, 0, W, H);
        var dark = document.documentElement.getAttribute('data-theme') !== 'light';
        var color = dark ? '#ffffff' : '#8fb0c9';
        /* Sekin o'zgaradigan yengil shamol */
        var wind = reduced ? 0 : Math.sin(elapsed * 0.13) * 7 + Math.sin(elapsed * 0.047 + 2) * 5;

        drawBottomGlow(dark);

        for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i];
            f.y += f.vy * dt * (reduced ? 0.55 : 1);
            f.sway += f.swaySpeed * dt;
            f.x += (Math.sin(f.sway) * f.swayAmp + wind * (0.35 + f.depth)) * dt;
            f.rot += f.rotSpeed * dt;
            f.twinkle += f.twinkleSpeed * dt;
            if (f.x < -14) f.x = W + 14; else if (f.x > W + 14) f.x = -14;
            if (f.y - f.r > H + 6) { flakes[i] = f = spawn(false); continue; }

            /* Tepada paydo bo'lish va pastda erib ketish — to'planish yo'q */
            var fade = Math.min(1, Math.max(0, (f.y + 10) / 46));
            var bottomFade = Math.min(1, Math.max(0, (H - f.y) / 60));
            var tw = reduced ? 1 : 0.82 + Math.sin(f.twinkle) * 0.18;
            var alpha = f.alpha * fade * bottomFade * tw;
            if (alpha <= 0.01) continue;

            if (f.crystal) {
                drawCrystal(f, color, alpha);
                continue;
            }
            /* Yaqindagi parchalar yumshoq nur bilan */
            if (f.depth > 0.62) {
                var glowR = f.r * 3.4;
                ctx.globalAlpha = alpha * (dark ? 0.32 : 0.30);
                ctx.drawImage(dark ? glowDark : glowLight, f.x - glowR, f.y - glowR, glowR * 2, glowR * 2);
            }
            ctx.globalAlpha = alpha;
            ctx.fillStyle = color;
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
