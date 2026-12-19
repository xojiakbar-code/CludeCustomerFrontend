/* b173: Luna 3D anime avatar — yengil procedural Three.js model (tashqi model fayli yo'q) */
(function () {
  'use strict';
  var panel = document.getElementById('aiAvatar3d');
  var stage = document.getElementById('aiAvatar3dStage');
  var toggle = document.getElementById('aiAvatar3dToggle');
  var statusEl = document.getElementById('aiAvatar3dStatus');
  if (!panel || !stage || !toggle) return;

  var LABELS = {
    uz: { title: 'Luna 3D', idle: 'Tayyor', thinking: "O'ylanyapti", talking: 'Gapiryapti', hint: 'Aylantirish uchun suring', show: "3D avatarni ko'rsatish", hide: '3D avatarni yashirish', loading: '3D avatar yuklanyapti...', failed: "3D avatar yuklanmadi. Internetni tekshirib, tugmani qayta bosing." },
    ru: { title: 'Luna 3D', idle: 'Готова', thinking: 'Думает', talking: 'Говорит', hint: 'Проведите, чтобы повернуть', show: 'Показать 3D-аватар', hide: 'Скрыть 3D-аватар', loading: '3D-аватар загружается...', failed: '3D-аватар не загрузился. Проверьте интернет и нажмите кнопку ещё раз.' },
    en: { title: 'Luna 3D', idle: 'Ready', thinking: 'Thinking', talking: 'Talking', hint: 'Drag to rotate', show: 'Show 3D avatar', hide: 'Hide 3D avatar', loading: 'Loading 3D avatar...', failed: 'The 3D avatar could not load. Check your connection and press the button again.' }
  };
  function lang() {
    var l = (window.I18N && I18N.currentLanguage) || localStorage.getItem('admin-language') || document.documentElement.lang || 'uz';
    return LABELS[l] ? l : 'uz';
  }
  function t(k) { return LABELS[lang()][k]; }

  var enabled = true;
  try { enabled = localStorage.getItem('cludeLuna3dAvatar') !== 'off'; } catch (e) {}
  var state = 'idle';
  var talkUntil = 0;
  var started = false;
  var failed = false;
  var raf = 0;
  var api = null;

  function refreshLabels() {
    var title = panel.querySelector('.ai-avatar3d-title');
    var hint = panel.querySelector('.ai-avatar3d-hint');
    if (title) title.textContent = t('title');
    if (hint) hint.textContent = t('hint');
    if (statusEl) statusEl.textContent = t(state);
    toggle.title = enabled ? t('hide') : t('show');
    toggle.setAttribute('aria-label', toggle.title);
    toggle.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    toggle.classList.toggle('active', enabled);
  }
  function setState(next) {
    if (next === 'talking') talkUntil = performance.now() + 1100;
    state = next || 'idle';
    if (statusEl) statusEl.textContent = t(state);
    if (api) api.setState(state, talkUntil);
  }
  window.__lunaAvatarState = setState;
  window.__lunaAvatarTalk = function () { setState('talking'); };

  function showFallback(msg) {
    stage.innerHTML = '<div class="ai-avatar3d-fallback"><div><img src="assets/luna-sparkle.png?v=20261219b173" alt="Luna"><div>' + msg + '</div></div></div>';
  }
  function applyEnabled() {
    panel.hidden = !enabled;
    refreshLabels();
    try { localStorage.setItem('cludeLuna3dAvatar', enabled ? 'on' : 'off'); } catch (e) {}
    if (enabled) start();
    else if (api) api.pause();
  }
  toggle.addEventListener('click', function () {
    if (enabled && failed) { failed = false; started = false; start(); return; }
    enabled = !enabled;
    applyEnabled();
  });
  new MutationObserver(refreshLabels).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  async function start() {
    if (started) { if (api) api.resume(); return; }
    started = true;
    showFallback(t('loading'));
    var THREE;
    try {
      THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
    } catch (e) {
      failed = true; started = false; showFallback(t('failed')); return;
    }
    if (!enabled) { started = false; return; }
    try { api = build(THREE); }
    catch (e) { failed = true; started = false; showFallback(t('failed')); return; }
    api.setState(state, talkUntil);
    api.resume();
  }

  function build(THREE) {
    stage.innerHTML = '';
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    stage.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.set(0, 0.18, 8.7);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x777788, 2.25));
    var key = new THREE.DirectionalLight(0xffffff, 3.2); key.position.set(3, 5, 5); scene.add(key);
    var rim = new THREE.DirectionalLight(0xffc7dd, 1.35); rim.position.set(-4, 2, -3); scene.add(rim);
    var fill = new THREE.PointLight(0xbfe3ff, 14, 12); fill.position.set(-2.5, 1.5, 3.5); scene.add(fill);

    var M = {
      skin: new THREE.MeshStandardMaterial({ color: 0xffd9c4, roughness: 0.62 }),
      hair: new THREE.MeshStandardMaterial({ color: 0xf6c453, roughness: 0.48 }),
      hairDark: new THREE.MeshStandardMaterial({ color: 0xd99a2b, roughness: 0.55 }),
      black: new THREE.MeshStandardMaterial({ color: 0x17171c, roughness: 0.5 }),
      white: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42 }),
      blue: new THREE.MeshStandardMaterial({ color: 0x2f80ed, roughness: 0.25 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x111116, roughness: 0.3 }),
      pink: new THREE.MeshStandardMaterial({ color: 0xff9eb8, roughness: 0.55, transparent: true, opacity: 0.72 }),
      lip: new THREE.MeshStandardMaterial({ color: 0xc94f68, roughness: 0.42 }),
      mouth: new THREE.MeshStandardMaterial({ color: 0x671f31, roughness: 0.5 }),
      gold: new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.32, metalness: 0.35 })
    };
    function mesh(geo, mat, x, y, z, sx, sy, sz, rx, ry, rz) {
      var m = new THREE.Mesh(geo, mat);
      m.position.set(x || 0, y || 0, z || 0);
      m.scale.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
      m.rotation.set(rx || 0, ry || 0, rz || 0);
      return m;
    }
    var sphere = function (r) { return new THREE.SphereGeometry(r, 32, 24); };
    var capsule = function (r, len) { return new THREE.CapsuleGeometry(r, len, 8, 18); };

    var root = new THREE.Group(); scene.add(root);
    var body = new THREE.Group(); root.add(body);
    root.position.y = -0.08;
    root.scale.setScalar(0.84);

    /* Oyoqlar va poyabzal */
    [-0.34, 0.34].forEach(function (x) {
      body.add(mesh(capsule(0.17, 0.72), M.skin, x, -2.03, 0));
      body.add(mesh(capsule(0.185, 0.34), M.white, x, -2.43, 0.01));
      body.add(mesh(sphere(0.28), M.black, x, -2.82, 0.13, 0.82, 0.48, 1.28));
      body.add(mesh(new THREE.TorusGeometry(0.19, 0.035, 10, 28), M.black, x, -2.62, 0.02, 1, 1, 1, Math.PI / 2));
    });

    /* Ko'ylak */
    body.add(mesh(new THREE.CylinderGeometry(0.58, 0.82, 1.18, 36), M.black, 0, -0.55, 0));
    body.add(mesh(new THREE.CylinderGeometry(0.82, 1.28, 1.02, 40, 1, true), M.black, 0, -1.48, 0));
    body.add(mesh(new THREE.TorusGeometry(1.27, 0.075, 12, 48), M.white, 0, -1.98, 0, 1, 1, 1, Math.PI / 2));
    body.add(mesh(new THREE.TorusGeometry(0.72, 0.07, 12, 40), M.gold, 0, -1.02, 0.02, 1, 1, 1, Math.PI / 2));
    body.add(mesh(new THREE.ConeGeometry(0.52, 0.42, 36), M.white, 0, 0.12, 0.03, 1, 1, 0.72, Math.PI));
    /* Ko'krakdagi bant */
    var chestBow = new THREE.Group(); chestBow.position.set(0, -0.08, 0.66); body.add(chestBow);
    chestBow.add(mesh(new THREE.ConeGeometry(0.24, 0.48, 20), M.black, -0.25, 0, 0, 1, 0.72, 0.42, 0, 0, Math.PI / 2));
    chestBow.add(mesh(new THREE.ConeGeometry(0.24, 0.48, 20), M.black, 0.25, 0, 0, 1, 0.72, 0.42, 0, 0, -Math.PI / 2));
    chestBow.add(mesh(sphere(0.13), M.gold, 0, 0, 0.04, 1, 0.9, 0.65));

    /* Qo'llar: yelka pivotlari animatsiya uchun */
    function makeArm(side) {
      var arm = new THREE.Group(); arm.position.set(0.66 * side, -0.12, 0.03); body.add(arm);
      arm.add(mesh(sphere(0.34), M.black, 0.08 * side, 0.02, 0, 1, 0.82, 0.9));
      var limb = mesh(capsule(0.16, 0.78), M.skin, 0.25 * side, -0.55, 0.02, 1, 1, 1, 0, 0, 0.22 * side);
      arm.add(limb);
      arm.add(mesh(sphere(0.19), M.skin, 0.39 * side, -1.08, 0.05, 0.9, 1.08, 0.9));
      arm.add(mesh(new THREE.TorusGeometry(0.18, 0.045, 10, 28), M.white, 0.34 * side, -0.93, 0.04, 1, 1, 1, Math.PI / 2, 0, 0.2 * side));
      arm.rotation.z = 0.16 * side;
      return arm;
    }
    var armL = makeArm(-1), armR = makeArm(1);

    /* Bo'yin va bosh */
    body.add(mesh(capsule(0.2, 0.28), M.skin, 0, 0.32, 0));
    body.add(mesh(new THREE.TorusGeometry(0.3, 0.055, 10, 32), M.black, 0, 0.36, 0.05, 1, 1, 1, Math.PI / 2));
    var head = new THREE.Group(); head.position.set(0, 1.22, 0); body.add(head);
    head.add(mesh(sphere(0.92), M.skin, 0, 0, 0, 0.92, 1.02, 0.9));
    head.add(mesh(sphere(0.34), M.skin, -0.84, -0.08, 0.02, 0.42, 0.72, 0.5));
    head.add(mesh(sphere(0.34), M.skin, 0.84, -0.08, 0.02, 0.42, 0.72, 0.5));

    /* Soch: tepa, peshona va ikki uzun dum */
    var hair = new THREE.Group(); head.add(hair);
    hair.add(mesh(sphere(0.98), M.hair, 0, 0.28, -0.17, 0.98, 0.92, 0.94));
    hair.add(mesh(sphere(0.72), M.hair, 0, 0.66, 0.34, 1.08, 0.58, 0.72));
    [-0.58, -0.3, 0, 0.3, 0.58].forEach(function (x, i) {
      hair.add(mesh(new THREE.ConeGeometry(0.25, 0.72, 20), i % 2 ? M.hairDark : M.hair, x, 0.48, 0.72, 1, 1, 0.58, Math.PI, 0, x * 0.22));
    });
    var tails = [];
    [-1, 1].forEach(function (side) {
      var tail = new THREE.Group(); tail.position.set(0.82 * side, 0.48, -0.08); hair.add(tail); tails.push(tail);
      for (var i = 0; i < 6; i++) {
        tail.add(mesh(sphere(0.34 - i * 0.018), i % 2 ? M.hairDark : M.hair,
          (0.13 + i * 0.055) * side, -0.28 - i * 0.38, -0.05 - i * 0.025,
          0.82, 1.28, 0.82, 0, 0, 0.12 * side));
      }
      tail.add(mesh(new THREE.ConeGeometry(0.22, 0.62, 18), M.hair, 0.47 * side, -2.62, -0.2, 1, 1, 0.8, Math.PI, 0, 0.08 * side));
      /* Qora bant */
      var bow = new THREE.Group(); bow.position.set(0.02 * side, 0.08, 0.34); tail.add(bow);
      bow.add(mesh(new THREE.ConeGeometry(0.2, 0.42, 18), M.black, -0.2, 0, 0, 1, 0.72, 0.4, 0, 0, Math.PI / 2));
      bow.add(mesh(new THREE.ConeGeometry(0.2, 0.42, 18), M.black, 0.2, 0, 0, 1, 0.72, 0.4, 0, 0, -Math.PI / 2));
      bow.add(mesh(sphere(0.11), M.black, 0, 0, 0.03));
      /* Yon lok */
      hair.add(mesh(capsule(0.17, 0.72), M.hair, 0.78 * side, -0.28, 0.42, 1, 1, 0.72, 0, 0, 0.08 * side));
    });

    /* Yuz */
    var eyes = [];
    [-0.34, 0.34].forEach(function (x) {
      var eye = new THREE.Group(); eye.position.set(x, 0.02, 0.79); head.add(eye); eyes.push(eye);
      eye.add(mesh(sphere(0.19), M.white, 0, 0, 0, 0.82, 1.22, 0.34));
      eye.add(mesh(sphere(0.125), M.blue, 0, -0.015, 0.055, 0.82, 1.22, 0.3));
      eye.add(mesh(sphere(0.062), M.dark, 0, -0.01, 0.095, 0.8, 1.25, 0.28));
      eye.add(mesh(sphere(0.035), M.white, -0.035, 0.075, 0.13, 1, 1, 0.35));
      eye.add(mesh(sphere(0.018), M.white, 0.045, -0.075, 0.13, 1, 1, 0.35));
      var lash = mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 24, Math.PI), M.dark, 0, 0.09, 0.075, 0.92, 0.72, 1, 0, 0, 0);
      eye.add(lash);
      var brow = mesh(new THREE.TorusGeometry(0.17, 0.018, 8, 24, Math.PI * 0.72), M.hairDark, x, 0.34, 0.8, 1, 0.55, 1, 0, 0, x < 0 ? 0.25 : Math.PI - 0.25 + Math.PI * 0.72);
      head.add(brow);
    });
    head.add(mesh(sphere(0.055), M.skin, 0, -0.18, 0.86, 0.7, 1.15, 0.55));
    head.add(mesh(sphere(0.17), M.pink, -0.52, -0.28, 0.72, 1.15, 0.55, 0.22));
    head.add(mesh(sphere(0.17), M.pink, 0.52, -0.28, 0.72, 1.15, 0.55, 0.22));
    var mouth = new THREE.Group(); mouth.position.set(0, -0.43, 0.82); head.add(mouth);
    var mouthInner = mesh(sphere(0.11), M.mouth, 0, 0, 0, 1.15, 0.42, 0.28); mouth.add(mouthInner);
    var lipTop = mesh(new THREE.TorusGeometry(0.105, 0.025, 10, 28, Math.PI), M.lip, 0, 0.018, 0.025, 1.15, 0.62, 1); mouth.add(lipTop);
    var lipBottom = mesh(new THREE.TorusGeometry(0.095, 0.023, 10, 28, Math.PI), M.lip, 0, -0.025, 0.025, 1.12, 0.58, 1, 0, 0, Math.PI); mouth.add(lipBottom);

    /* Atrofdagi uchqunlar va soya */
    var sparkles = [];
    for (var i = 0; i < 14; i++) {
      var s = mesh(new THREE.OctahedronGeometry(0.045 + (i % 3) * 0.018), i % 3 ? M.gold : M.white,
        Math.sin(i * 2.4) * (1.35 + (i % 4) * 0.14), -1.8 + (i % 7) * 0.58, -0.55 + (i % 3) * 0.28);
      s.userData.phase = i * 0.73; scene.add(s); sparkles.push(s);
    }
    var shadow = mesh(new THREE.CircleGeometry(1.18, 40), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18 }), 0, -3.02, -0.08, 1, 0.28, 1, -Math.PI / 2);
    scene.add(shadow);

    var targetRotY = 0, rotY = 0, targetRotX = 0, rotX = 0, dragging = false, lastX = 0, lastY = 0;
    var pointerX = 0, pointerY = 0;
    stage.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; lastY = e.clientY; stage.setPointerCapture(e.pointerId); });
    stage.addEventListener('pointermove', function (e) {
      var r = stage.getBoundingClientRect();
      pointerX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      pointerY = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
      if (!dragging) return;
      targetRotY += (e.clientX - lastX) * 0.012;
      targetRotX = Math.max(-0.22, Math.min(0.22, targetRotX + (e.clientY - lastY) * 0.006));
      lastX = e.clientX; lastY = e.clientY;
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (name) {
      stage.addEventListener(name, function () { dragging = false; });
    });

    function resize() {
      var w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = w < 170 ? 9.4 : 8.7;
      camera.updateProjectionMatrix();
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
    window.addEventListener('resize', resize);
    resize();

    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var currentState = 'idle', currentTalkUntil = 0, blinkAt = performance.now() + 1800, blinkUntil = 0;
    var running = false;
    function frame(now) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      var time = now * 0.001;
      var talking = currentState === 'talking' && now < currentTalkUntil;
      var thinking = currentState === 'thinking';
      if (currentState === 'talking' && !talking) { currentState = 'idle'; state = 'idle'; if (statusEl) statusEl.textContent = t('idle'); }
      var amp = reduced ? 0.15 : 1;
      body.position.y = Math.sin(time * (thinking ? 3.1 : 1.75)) * 0.045 * amp;
      body.rotation.z = Math.sin(time * 1.25) * 0.018 * amp;
      head.rotation.z = (thinking ? -0.1 : Math.sin(time * 0.9) * 0.035) * amp;
      head.rotation.x = (thinking ? -0.08 : talking ? Math.sin(time * 7.5) * 0.025 : Math.sin(time * 1.1) * 0.018) * amp;
      head.rotation.y = (dragging ? 0 : pointerX * 0.12 + (thinking ? Math.sin(time * 1.7) * 0.08 : 0)) * amp;
      tails[0].rotation.z = Math.sin(time * 1.8) * 0.045 * amp;
      tails[1].rotation.z = -Math.sin(time * 1.8 + 0.5) * 0.045 * amp;
      armL.rotation.z = -0.16 + Math.sin(time * 1.7) * 0.07 * amp;
      armL.rotation.x = Math.sin(time * 1.35) * 0.06 * amp;
      if (thinking) {
        armR.rotation.z += ((-2.15) - armR.rotation.z) * 0.08;
        armR.rotation.x += ((-0.45) - armR.rotation.x) * 0.08;
      } else if (talking) {
        armR.rotation.z = 0.35 + Math.sin(time * 6.2) * 0.16 * amp;
        armR.rotation.x = -0.28 + Math.cos(time * 5.4) * 0.12 * amp;
      } else {
        armR.rotation.z += ((0.16 + Math.sin(time * 1.7 + 1) * 0.07 * amp) - armR.rotation.z) * 0.08;
        armR.rotation.x += ((Math.sin(time * 1.35 + 1) * 0.06 * amp) - armR.rotation.x) * 0.08;
      }
      if (now > blinkAt) { blinkUntil = now + 125; blinkAt = now + 2200 + Math.random() * 2400; }
      var eyeScale = now < blinkUntil ? 0.1 : 1;
      eyes.forEach(function (eye) { eye.scale.y += (eyeScale - eye.scale.y) * 0.55; eye.position.y = 0.02 + (thinking ? 0.035 : 0); });
      var mouthOpen = talking ? 0.55 + Math.abs(Math.sin(time * 13.5) * 0.75 + Math.sin(time * 7.3) * 0.35) : 0.16;
      mouthInner.scale.y += ((talking ? mouthOpen : 0.42) - mouthInner.scale.y) * 0.45;
      mouth.scale.x = talking ? 1 + Math.sin(time * 9) * 0.05 : 1;
      sparkles.forEach(function (s) {
        s.rotation.y += 0.025 * amp; s.rotation.x += 0.012 * amp;
        s.position.y += Math.sin(time * 1.8 + s.userData.phase) * 0.0016 * amp;
      });
      if (!dragging) { targetRotY += (pointerX * 0.16 - targetRotY) * 0.012; targetRotX += (pointerY * 0.05 - targetRotX) * 0.012; }
      rotY += (targetRotY - rotY) * 0.09;
      rotX += (targetRotX - rotX) * 0.09;
      root.rotation.y = rotY;
      root.rotation.x = rotX;
      renderer.render(scene, camera);
    }
    return {
      setState: function (next, until) { currentState = next || 'idle'; currentTalkUntil = until || 0; },
      resume: function () { if (!running && enabled && !document.hidden) { running = true; resize(); raf = requestAnimationFrame(frame); } },
      pause: function () { running = false; cancelAnimationFrame(raf); }
    };
  }

  document.addEventListener('visibilitychange', function () {
    if (!api) return;
    if (document.hidden) api.pause(); else if (enabled) api.resume();
  });
  refreshLabels();
  applyEnabled();
})();
