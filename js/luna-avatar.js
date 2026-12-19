/* b199: xira fon chetlarni to'ldiradi, Luna markazda to'liq bo'y; b198: to'liq bo'y kesilmaydigan kadr (contain); b197: bosh kesilmaydigan kadr; b196: bir xil video kadri, identity savolida 1-video; b195: mikrofon faqat tugma bosilganda; Luna band/xato holati telefonda ham ko'rinadi */
(function () {
  'use strict';
  var panel = document.getElementById('aiAvatar3d');
  var stage = document.getElementById('aiAvatar3dStage');
  var toggle = document.getElementById('aiAvatar3dToggle');
  var statusEl = document.getElementById('aiAvatar3dStatus');
  var messages = document.getElementById('aiMessages');
  if (!panel || !stage || !toggle) return;

  var LABELS = {
    uz: { title: 'Luna 3D', idle: 'Tayyor', thinking: "O'ylanyapti", talking: 'Gapiryapti', hint: 'Esc — chiqish', show: "To'liq ekran anime rejimini ochish", hide: 'Anime rejimidan chiqish', loading: 'Anime sahnasi yuklanyapti...', failed: "Anime sahnasi yuklanmadi. Internetni tekshirib, qayta urining.", retry: 'Qayta urinish', voiceOn: "Ovozni o'chirish", voiceOff: 'Ovozni yoqish', mic: 'Mikrofon bilan gapirish', listening: 'Eshityapman', micNo: 'Mikrofon bu brauzerda ishlamaydi', micDenied: "Mikrofonga ruxsat berilmadi. Brauzer sozlamalaridan ruxsat bering.", micNoSpeech: 'Ovoz eshitilmadi, yana urinib ko\'ring', busy: "Luna o'ylanyapti, biroz kuting", confirmWait: 'Avval tasdiqlash kartasidagi tugmani bosing' },
    ru: { title: 'Luna 3D', idle: 'Готова', thinking: 'Думает', talking: 'Говорит', hint: 'Esc — выйти', show: 'Открыть полноэкранный аниме-режим', hide: 'Выйти из аниме-режима', loading: 'Аниме-сцена загружается...', failed: 'Аниме-сцена не загрузилась. Проверьте интернет и попробуйте снова.', retry: 'Повторить', voiceOn: 'Выключить голос', voiceOff: 'Включить голос', mic: 'Говорить в микрофон', listening: 'Слушаю', micNo: 'Микрофон не работает в этом браузере', micDenied: 'Нет доступа к микрофону. Разрешите его в настройках браузера.', micNoSpeech: 'Голос не услышан, попробуйте ещё раз', busy: 'Луна думает, подождите немного', confirmWait: 'Сначала нажмите кнопку на карточке подтверждения' },
    en: { title: 'Luna 3D', idle: 'Ready', thinking: 'Thinking', talking: 'Talking', hint: 'Esc to exit', show: 'Open full-screen anime mode', hide: 'Exit anime mode', loading: 'Loading anime scene...', failed: 'The anime scene could not load. Check your connection and try again.', retry: 'Try again', voiceOn: 'Mute voice', voiceOff: 'Unmute voice', mic: 'Speak with microphone', listening: 'Listening', micNo: 'Microphone is not supported in this browser', micDenied: 'Microphone access was denied. Allow it in your browser settings.', micNoSpeech: 'No speech heard, please try again', busy: 'Luna is thinking, please wait', confirmWait: 'First tap a button on the confirmation card' }
  };
  function lang() {
    var l = (window.I18N && I18N.currentLanguage) || localStorage.getItem('admin-language') || document.documentElement.lang || 'uz';
    return LABELS[l] ? l : 'uz';
  }
  function t(k) { return LABELS[lang()][k]; }

  var enabled = false;
  try { enabled = localStorage.getItem('cludeLunaAnimeMode') === 'full'; } catch (e) {}
  var state = 'idle';
  var baseState = 'idle'; /* gapirish tugagach shu holatga qaytadi (thinking yo'qolmasin) */
  var talkUntil = 0;
  var talkTimer = 0;
  var started = false;
  var failed = false;
  var raf = 0;
  var api = null;
  var voiceOn = true;
  try { voiceOn = localStorage.getItem('cludeLunaVoice') !== 'off'; } catch (e) {}
  var speaking = false;
  var listening = false;
  var busyThinking = false;
  var identityTurn = false; /* 'sen kimsan' kabi savolda talking emas, 1-salom videosi */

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
    toggle.classList.toggle('listening', !!(enabled && listening));
    var vb = document.getElementById('aiAvatarVoiceBtn');
    if (vb) { vb.title = voiceOn ? t('voiceOn') : t('voiceOff'); vb.setAttribute('aria-label', vb.title); vb.classList.toggle('off', !voiceOn); }
    var mb = document.getElementById('aiMicBtn');
    if (mb) { mb.title = listening ? t('listening') : busyThinking ? t('busy') : t('mic'); mb.setAttribute('aria-label', mb.title); mb.classList.toggle('listening', listening); mb.classList.toggle('thinking', !!(busyThinking && !listening)); }
    if (listening && statusEl) statusEl.textContent = t('listening');
  }
  function setState(next) {
    if (next === 'thinking') busyThinking = true;
    else if (next === 'idle') busyThinking = false;
    refreshLabels();
    /* Gapirib turganda tashqi 'idle/thinking' (masalan yuborish tugmasi
       holati) og'iz harakatini to'xtatmasin — faqat qaytish holati yangilanadi.
       Ilgari __lunaSpeak dan keyin setSendState(false) idle qilib,
       talking video darhol stillga qaytib ketardi. */
    if (next === 'thinking' && listening) stopMic(true);
    if (identityTurn && next === 'talking' && !greetingActive) next = 'idle';
    if (next !== 'talking' && (speaking || greetingActive)) { baseState = next || 'idle'; return; }
    if (next === 'talking') {
      talkUntil = performance.now() + 1100;
      clearTimeout(talkTimer);
      talkTimer = setTimeout(function () {
        if (state === 'talking' && !speaking && performance.now() >= talkUntil) {
          state = baseState;
          if (statusEl) statusEl.textContent = t(state);
          if (api) api.setState(state, talkUntil);
        }
      }, 1150);
    } else baseState = next || 'idle';
    state = next || 'idle';
    if (statusEl) statusEl.textContent = t(state);
    if (api) api.setState(state, talkUntil);
  }
  window.__lunaAvatarState = setState;
  window.__lunaAvatarTalk = function () { setState('talking'); };


  /* b181: Subtitr + ovoz — avval server TTS (MP3), bo'lmasa brauzer ovozi; mikrofon */
  function cleanForSpeech(text) {
    return String(text || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ')
      .replace(/[#>*_`|~•·]/g, ' ')
      .replace(/[—–]/g, ', ')
      .replace(/[()\[\]{}]/g, ' ')
      .replace(/\s+([,.!?…:;])/g, '$1')
      .replace(/([.!?…])\1+/g, '$1')
      .replace(/\s+/g, ' ').trim().slice(0, 2400);
  }
  function pickVoice(code) {
    try {
      var vs = speechSynthesis.getVoices() || [];
      if (!vs.length) return null;
      var order = code === 'uz' ? ['uz', 'ru', 'en'] : code === 'ru' ? ['ru', 'en', 'uz'] : ['en', 'ru', 'uz'];
      for (var i = 0; i < order.length; i++) {
        var pref = vs.filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf(order[i]) === 0; });
        if (pref.length) {
          var female = pref.filter(function (v) { return /female|woman|zira|dilnoza|sevara|madina|aigul|elena|irina|katya|milena|google/i.test(v.name); });
          return female[0] || pref[0];
        }
      }
      return vs.filter(function (v) { return v.default; })[0] || vs[0];
    } catch (e) { return null; }
  }

  /* b187: subtitr chiqmaydi — Luna faqat ovoz bilan gapiradi */
  var speakSeq = 0, speakWatch = 0;
  var greetingActive = false, greetingPending = false, greetingTapArmed = false;
  var GREETING_TEXT = 'Salom! Men Luna. Qanday yordam bera olaman?';
  var voiceAudio = null, voiceAudioUrl = '';
  function stopSpeech() {
    speaking = false; speakSeq++;
    greetingPending = false;
    if (greetingActive) {
      greetingActive = false;
      if (api && api.stopGreeting) api.stopGreeting();
    }
    clearInterval(speakWatch);
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    if (voiceAudio) {
      try { voiceAudio.pause(); voiceAudio.removeAttribute('src'); voiceAudio.load(); } catch (e) {}
    }
    if (voiceAudioUrl) { try { URL.revokeObjectURL(voiceAudioUrl); } catch (e) {} voiceAudioUrl = ''; }
    if (state === 'talking') setState(baseState);
  }
  /* Telefon brauzeri ovozni faqat foydalanuvchi harakati ichida ochadi —
     kub/mikrofon/yuborish bosilganda audio elementni jim ovoz bilan ochib qo'yamiz */
  var SILENT_MP3 = 'data:audio/wav;base64,UklGRmQGAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YUAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
  window.__lunaPrimeVoice = function () {
    try {
      if (!voiceAudio) { voiceAudio = new Audio(); voiceAudio.preload = 'auto'; }
      if (!speaking && voiceAudio.paused) {
        voiceAudio.src = SILENT_MP3;
        var p = voiceAudio.play();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
    try {
      if (window.speechSynthesis) {
        speechSynthesis.getVoices();
        if (speechSynthesis.paused) speechSynthesis.resume();
      }
    } catch (e) {}
  };
  function ttsApiBase() {
    return (window.__API_BASE_URL__ || 'https://cloud-api-lb.xojiakbarxasanboyev28.workers.dev').replace(/\/$/, '');
  }
  function fetchTtsChunk(text, code) {
    var token = '';
    try { token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken') || ''; } catch (e) {}
    function once(base) {
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 30000) : 0;
      return fetch(base + '/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
        body: JSON.stringify({ text: text, lang: code }),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        clearTimeout(timer);
        if (!res.ok) throw new Error('tts_' + res.status);
        return res.blob();
      }).then(function (blob) {
        if (!blob || blob.size < 500) throw new Error('tts_empty');
        return URL.createObjectURL(blob);
      });
    }
    /* LB javob bermasa to'g'ridan-to'g'ri Render'dan olamiz (telefonda ovoz yo'qolmasin) */
    return once(ttsApiBase()).catch(function () {
      return once('https://cludecustomerbackend.onrender.com');
    });
  }
  function speechChunks(clean, size, firstSize) {
    var sentences = clean.replace(/(\d)\.(\d)/g, '$1\u0001$2').match(/[^.!?…]+[.!?…]*/g) || [clean];
    var out = [];
    sentences.forEach(function (sent) {
      var rest = sent.replace(/\u0001/g, '.').trim();
      while (rest.length > size) {
        var cut = rest.lastIndexOf(' ', size);
        if (cut < size * 0.4) cut = size;
        out.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
      }
      if (rest) out.push(rest);
    });
    /* Kichik bo'laklarni birlashtiramiz — so'rovlar kam bo'ladi.
       Birinchi bo'lak kichik qoladi: ovoz tez boshlanadi. */
    var merged = [];
    out.forEach(function (c) {
      var limit = merged.length === 1 && firstSize ? firstSize : size;
      if (merged.length && (merged[merged.length - 1].length + c.length + 1) <= limit) merged[merged.length - 1] += ' ' + c;
      else merged.push(c);
    });
    return merged.filter(Boolean);
  }
  function finishSpeaking(mySeq) {
    if (mySeq !== speakSeq) return;
    speaking = false; talkUntil = 0; setState(baseState);
  }
  /* Server TTS: MP3 bo'laklab keladi, keyingi bo'lak oldindan yuklanadi */
  function speakServer(clean, code, mySeq, onFail) {
    var chunks = speechChunks(clean, 340, 150);
    if (!chunks.length) { onFail(); return; }
    if (!voiceAudio) { voiceAudio = new Audio(); voiceAudio.preload = 'auto'; }
    var idx = 0, started = false;
    var nextPromise = fetchTtsChunk(chunks[0], code);
    function playNext() {
      if (mySeq !== speakSeq || !enabled || !voiceOn) return;
      if (idx >= chunks.length) { finishSpeaking(mySeq); return; }
      var current = nextPromise;
      var chunkText = chunks[idx];
      idx++;
      nextPromise = idx < chunks.length ? fetchTtsChunk(chunks[idx], code) : null;
      if (nextPromise) nextPromise.catch(function () {});
      current.then(function (url) {
        if (mySeq !== speakSeq || !enabled || !voiceOn) { try { URL.revokeObjectURL(url); } catch (e) {} return; }
        if (voiceAudioUrl) { try { URL.revokeObjectURL(voiceAudioUrl); } catch (e) {} }
        voiceAudioUrl = url;
        voiceAudio.muted = false; voiceAudio.volume = 1;
        voiceAudio.src = url;
        voiceAudio.onplaying = function () {
          if (mySeq !== speakSeq) return;
          started = true;
        };
        voiceAudio.onended = function () { if (mySeq === speakSeq) playNext(); };
        voiceAudio.onerror = function () {
          if (mySeq !== speakSeq) return;
          if (!started) onFail(); else playNext();
        };
        var p = voiceAudio.play();
        if (p && p.then) {
          p.then(function () { started = true; }).catch(function () {
            if (mySeq !== speakSeq) return;
            if (!started) onFail(); else playNext();
          });
        } else started = true;
      }).catch(function () {
        if (mySeq !== speakSeq) return;
        if (!started) onFail(); else playNext();
      });
    }
    playNext();
  }
  /* Zaxira: brauzerning o'z ovozi */
  function speakLocal(clean, code, mySeq) {
    if (!window.speechSynthesis) { showNotice(clean, 20000); finishSpeaking(mySeq); return; }
    var chunks = speechChunks(clean, 140);
    function begin(attempt) {
      if (mySeq !== speakSeq || !enabled || !voiceOn) return;
      var voice = pickVoice(code);
      if (!voice && attempt < 6) { setTimeout(function () { begin(attempt + 1); }, 250); return; }
      var left = chunks.length, retried = false;
      clearInterval(speakWatch);
      speakWatch = setInterval(function () {
        try { if (speechSynthesis.paused) speechSynthesis.resume(); } catch (e) {}
      }, 1000);
      var deadline = Date.now() + Math.max(8000, clean.length * 220);
      var guard = setInterval(function () {
        if (mySeq !== speakSeq) { clearInterval(guard); return; }
        if (Date.now() > deadline) {
          clearInterval(guard); clearInterval(speakWatch);
          finishSpeaking(mySeq);
        }
      }, 1000);
      chunks.forEach(function (chunk) {
        var u = new SpeechSynthesisUtterance(chunk);
        u.lang = voice && voice.lang ? voice.lang : (code === 'uz' ? 'uz-UZ' : code === 'ru' ? 'ru-RU' : 'en-US');
        if (voice) u.voice = voice;
        u.volume = 1; u.rate = 0.98; u.pitch = 1.05;
        u.onend = function () {
          if (mySeq !== speakSeq) return;
          if (--left <= 0) { clearInterval(guard); clearInterval(speakWatch); finishSpeaking(mySeq); }
        };
        u.onerror = function (ev) {
          if (mySeq !== speakSeq) return;
          if (ev && (ev.error === 'interrupted' || ev.error === 'canceled')) return;
          if (!retried) {
            retried = true;
            try {
              var u2 = new SpeechSynthesisUtterance(chunk);
              u2.volume = 1; u2.rate = 1.0;
              u2.onend = u.onend; u2.onerror = u.onend;
              setTimeout(function () { if (mySeq === speakSeq) speechSynthesis.speak(u2); }, 120);
              return;
            } catch (e) {}
          }
          u.onend();
        };
        speechSynthesis.speak(u);
      });
      try { if (speechSynthesis.paused) speechSynthesis.resume(); } catch (e) {}
    }
    setTimeout(function () { begin(0); }, 60);
  }
  /* b184: Salomlashuv — ESKI Reze videosi o'z ovozi bilan bir marta o'ynaydi.
     U tugashi bilan avtomatik ikkinchi, qimirlamaydigan still idle videoga o'tadi:
     savol berilguncha ham, savolga javob berilgandan keyin ham shu still turadi.
     Keyingi javoblar TTS bilan o'qiladi. Video bo'lmasa TTS salom beradi. */
  function finishGreeting() {
    if (!greetingActive) return;
    greetingActive = false; speaking = false; talkUntil = 0;
    setState(baseState);
  }
  function armGreetingTap() {
    if (greetingTapArmed) return;
    greetingTapArmed = true;
    document.addEventListener('pointerdown', function once() {
      greetingTapArmed = false;
      if (enabled && voiceOn && !speaking && !greetingActive) playGreeting();
    }, { once: true, capture: true });
  }
  function playGreeting() {
    if (!enabled || speaking || greetingActive) return;
    if (!api) { greetingPending = true; return; }
    if (!api.playGreeting) {
      /* 3D zaxira sahna: salom TTS bilan */
      window.__lunaSpeak(lang() === 'ru' ? 'Привет! Я Луна. Чем могу помочь?' : lang() === 'en' ? 'Hello! I am Luna. How can I help?' : GREETING_TEXT);
      return;
    }
    greetingPending = false;
    stopMic(true);
    greetingActive = true; speaking = true;
    setState('talking');
    api.playGreeting(voiceOn, {
      onEnd: function () { finishGreeting(); },
      onBlocked: function () {
        /* Brauzer ovozni blokladi: birinchi bosishda salom ovoz bilan o'ynaydi */
        if (!greetingActive) return;
        finishGreeting(); armGreetingTap();
      }
    });
  }
  window.__lunaPlayGreeting = playGreeting;
  function isIdentityQuestion(text) {
    var q = String(text || '').toLowerCase().replace(/[’']/g, "'");
    return /(sen\s+kimsan|kimsan|kimman\s+deding|isming\s+nima|o'zing\s+kim|who\s+are\s+you|what\s+is\s+your\s+name|кто\s+ты|как\s+тебя\s+зовут)/i.test(q);
  }
  window.__lunaPrepareAnswer = function (userText) { identityTurn = isIdentityQuestion(userText); };
  window.__lunaSpeak = function (text, userText) {
    if (!enabled) return;
    var clean = cleanForSpeech(text);
    if (!clean) return;
    stopMic(true);
    stopSpeech();
    if (identityTurn || isIdentityQuestion(userText)) {
      identityTurn = false;
      playGreeting(); /* 1-video o'z ovozi bilan, talking/TTS emas */
      return;
    }
    var mySeq = ++speakSeq;
    var cyr = (clean.match(/[\u0400-\u04FF]/g) || []).length;
    var code = cyr > clean.length * 0.25 ? 'ru' : lang() === 'ru' ? 'ru' : lang() === 'en' ? 'en' : 'uz';
    if (!voiceOn) { speaking = false; setState(baseState); return; }
    speaking = true;
    setState('talking');
    speakServer(clean, code, mySeq, function () {
      if (mySeq === speakSeq && enabled && voiceOn) speakLocal(clean, code, mySeq);
      else if (mySeq === speakSeq) finishSpeaking(mySeq);
    });
  };
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = function () { try { speechSynthesis.getVoices(); } catch (e) {} };

  /* b195: Telefonda chat yashirin — mic xatosi, band holat va ovoz
     ishlamay qolsa javob shu kichik kartada ko'rinadi (aks holda jimlik). */
  var noticeTimer = 0;
  function showNotice(text, ms) {
    var composer = document.querySelector('.ai-composer');
    if (!composer || !text) return;
    var el = document.getElementById('aiLunaNotice');
    if (!el) {
      el = document.createElement('div');
      el.id = 'aiLunaNotice'; el.className = 'ai-luna-notice'; el.setAttribute('role', 'status');
      composer.insertBefore(el, composer.firstChild);
    }
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(hideNotice, ms || 6000);
  }
  function hideNotice() {
    clearTimeout(noticeTimer);
    var el = document.getElementById('aiLunaNotice');
    if (el) el.classList.remove('show');
  }
  window.__lunaNotice = showNotice;
  function confirmPending() {
    var dock = document.getElementById('aiConfirmDock');
    return !!(dock && dock.children.length);
  }

  /* b193: Mikrofon faqat tugma bosilganda yoqiladi; salom/javobdan keyin o'zi tinglamaydi. */
  var recognition = null, micSeq = 0, micTimer = 0;
  var micDenied = false;
  function stopMic(silent) {
    micSeq++;
    clearTimeout(micTimer);
    var rec = recognition; recognition = null;
    var was = listening; listening = false;
    if (rec) { try { rec.onresult = rec.onend = rec.onerror = rec.onstart = null; } catch (e) {}
      try { rec.abort(); } catch (e) {}
      try { rec.stop(); } catch (e) {} }
    if (was || !silent) refreshLabels();
    if (statusEl && !listening) statusEl.textContent = t(state);
  }
  window.__lunaStopMic = stopMic;
  function startMic() {
    var input = document.getElementById('aiInput');
    var sendBtn = document.getElementById('aiSend');
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!input || listening || recognition) return;
    /* Luna band paytda mic ochilmaydi: aks holda yozuv tugashi Stop
       tugmasini bosib generatsiyani/tasdiqni bekor qilib yuborardi */
    if (busyThinking || (sendBtn && sendBtn.classList.contains('stop'))) {
      showNotice(confirmPending() ? t('confirmWait') : t('busy'));
      return;
    }
    if (!SR) { micDenied = true; input.placeholder = t('micNo'); showNotice(t('micNo'), 8000); return; }
    hideNotice();
    stopSpeech();
    var mySeq = ++micSeq;
    var rec = new SR(); recognition = rec;
    rec.lang = lang() === 'ru' ? 'ru-RU' : lang() === 'en' ? 'en-US' : 'uz-UZ';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    var finalText = '', sent = false;
    rec.onstart = function () { if (mySeq === micSeq) { listening = true; refreshLabels(); } };
    rec.onresult = function (ev) {
      if (mySeq !== micSeq) return;
      var interim = '';
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) finalText += ev.results[i][0].transcript;
        else interim += ev.results[i][0].transcript;
      }
      input.value = (finalText + interim).trim();
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    rec.onend = function () {
      if (mySeq !== micSeq) return;
      recognition = null; listening = false; clearTimeout(micTimer); refreshLabels();
      if (statusEl) statusEl.textContent = t(state);
      if (enabled && finalText.trim() && sendBtn && !sent && !sendBtn.classList.contains('stop')) {
        sent = true;
        sendBtn.click();
      } else if (enabled && finalText.trim() && sendBtn && sendBtn.classList.contains('stop')) {
        /* Yozuv paytida Luna band bo'lib qoldi — Stop bosilmaydi, matn saqlanadi */
        showNotice(confirmPending() ? t('confirmWait') : t('busy'));
      } else if (enabled && !finalText.trim()) {
        input.value = '';
      }
    };
    rec.onerror = function (ev) {
      if (mySeq !== micSeq) return;
      recognition = null; listening = false; clearTimeout(micTimer); refreshLabels();
      if (statusEl) statusEl.textContent = t(state);
      var err = ev && ev.error;
      if (err === 'not-allowed' || err === 'service-not-allowed' || err === 'audio-capture') {
        micDenied = true;
        showNotice(t('micDenied'), 8000);
        return;
      }
      if (err === 'no-speech') showNotice(t('micNoSpeech'));
    };
    try {
      rec.start(); listening = true; refreshLabels();
      clearTimeout(micTimer);
      micTimer = setTimeout(function () {
        if (mySeq === micSeq && listening) stopMic(true);
      }, 30000);
    } catch (e) {
      recognition = null; listening = false; refreshLabels();
    }
  }
  function setupMic() {
    var boxEl = document.querySelector('.ai-composer-box');
    var input = document.getElementById('aiInput');
    var sendBtn = document.getElementById('aiSend');
    if (!boxEl || !input || document.getElementById('aiMicBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'aiMicBtn';
    btn.className = 'ai-btn ai-icon-btn ai-mic-btn';
    btn.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>';
    boxEl.insertBefore(btn, sendBtn);
    if (sendBtn) sendBtn.addEventListener('click', function () { if (listening) stopMic(true); window.__lunaPrimeVoice(); });
    /* Yozishga bosilsa mikrofon o'chadi — matn buzilmaydi */
    input.addEventListener('focus', function () { if (listening || recognition) stopMic(true); });
    btn.addEventListener('click', function () {
      window.__lunaPrimeVoice();
      if (listening || recognition) { stopMic(); return; }
      micDenied = false;
      startMic();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopMic(true);
    });
  }
  function setupVoiceBtn() {
    var head = panel.querySelector('.ai-avatar3d-head');
    if (!head || document.getElementById('aiAvatarVoiceBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'aiAvatarVoiceBtn';
    btn.className = 'ai-avatar3d-voice';
    btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path class="vw" d="M15.5 8.5a5 5 0 0 1 0 7"/><path class="vw" d="M18.5 5.5a9.4 9.4 0 0 1 0 13"/></svg>';
    btn.addEventListener('click', function () {
      voiceOn = !voiceOn;
      try { localStorage.setItem('cludeLunaVoice', voiceOn ? 'on' : 'off'); } catch (e) {}
      window.__lunaPrimeVoice();
      if (!voiceOn) stopSpeech();
      refreshLabels();
      if (voiceOn && enabled && !speaking) playGreeting();
    });
    head.appendChild(btn);
  }
  setupMic(); setupVoiceBtn();

  function showFallback(msg, retry) {
    stage.innerHTML = '<div class="ai-avatar3d-fallback"><div><img src="assets/luna-sparkle.png?v=20261219b199" alt="Luna"><div>' + msg + '</div>' +
      (retry ? '<button type="button" class="ai-btn" id="aiAvatar3dRetry" style="margin-top:14px">' + t('retry') + '</button>' : '') + '</div></div>';
    var btn = document.getElementById('aiAvatar3dRetry');
    if (btn) btn.addEventListener('click', function () { failed = false; started = false; start(); });
  }
  function scrollMessages() {
    if (!messages) return;
    requestAnimationFrame(function () { messages.scrollTop = messages.scrollHeight; });
  }
  function applyEnabled() {
    document.body.classList.toggle('luna-anime-mode', enabled);
    panel.hidden = !enabled;
    refreshLabels();
    try { localStorage.setItem('cludeLunaAnimeMode', enabled ? 'full' : 'off'); } catch (e) {}
    if (enabled) {
      voiceOn = true;
      try { localStorage.setItem('cludeLunaVoice', 'on'); } catch (e) {}
      micDenied = false;
      start(); scrollMessages();
      /* Salom: video asl ovozi bilan. Mikrofon o'zi yoqilmaydi — faqat tugma bosilganda. */
      setTimeout(function () { if (enabled && !speaking) playGreeting(); }, 350);
    }
    else { hideNotice(); if (api) api.pause(); stopSpeech(); stopMic(true); }
    if (api) requestAnimationFrame(function () { api.resize(); });
  }
  toggle.addEventListener('click', function () {
    window.__lunaPrimeVoice();
    enabled = !enabled;
    applyEnabled();
  });
  document.addEventListener('keydown', function (e) {
    if (enabled && e.key === 'Escape' && !document.querySelector('.ai-modal-bg.open,.ai-lightbox.open')) {
      var hist = document.getElementById('aiHistory');
      if (hist && !hist.hidden) { hist.hidden = true; return; }
      enabled = false;
      applyEnabled();
    }
  });
  new MutationObserver(refreshLabels).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  var composer = document.querySelector('.ai-composer');
  function syncComposerOffset() {
    if (!composer) return;
    var h = composer.offsetHeight || 0;
    document.body.style.setProperty('--luna-messages-bottom', (h + 20) + 'px');
  }
  if (composer && window.ResizeObserver) new ResizeObserver(syncComposerOffset).observe(composer);
  syncComposerOffset();

  /* b185: Uch video tartibi —
     1-video: eski Reze salom videosi (luna-reze-voice.mp4, 8s, o'z ovozi bilan);
     2-video: javob berayotganda ovozsiz talking video (luna-reze-talking.mp4 —
     og'zi qimirlaydi, qo'llari harakatlanadi, loop; ovoz TTS'dan keladi);
     3-video: qimirlamaydigan still idle (luna-reze-idle-still.mp4).
     Salom tugashi bilan stillga, javob (streaming/TTS) boshlanishi bilan
     talking'ga, javob tugashi bilan yana stillga o'tiladi.
     Talking video yuklanmasa still turadi; salom videosi yuklanmasa 3D zaxira. */
  function buildVideo() {
    function makeVideo(src, cls) {
      var v = document.createElement('video');
      v.className = 'ai-avatar3d-video ' + cls;
      v.src = src;
      v.muted = true;
      v.defaultMuted = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.setAttribute('muted', '');
      v.setAttribute('playsinline', '');
      v.setAttribute('aria-hidden', 'true');
      v.disablePictureInPicture = true;
      v.style.transform = 'none';
      return v;
    }
    function waitCanPlay(v, ms) {
      return new Promise(function (resolve, reject) {
        var settled = false;
        var timer = setTimeout(function () { if (!settled) { settled = true; reject(new Error('video timeout')); } }, ms);
        v.addEventListener('canplay', function () {
          if (settled) return;
          settled = true; clearTimeout(timer); resolve(v);
        });
        v.addEventListener('error', function () {
          if (!settled) { settled = true; clearTimeout(timer); reject(new Error('video error')); }
        }, true);
        v.load();
      });
    }
    var greetVideo = makeVideo('assets/luna-reze-voice.mp4?v=20261219b199', 'ai-avatar3d-video-greet');
    var talkVideo = makeVideo('assets/luna-reze-talking.mp4?v=20261219b199', 'ai-avatar3d-video-talk');
    var idleVideo = makeVideo('assets/luna-reze-idle-still.mp4?v=20261219b199', 'ai-avatar3d-video-idle');
    talkVideo.loop = true;
    idleVideo.loop = true;
    idleVideo.autoplay = true;
    /* b199: har videoning xira nusxasi fon bo'lib ekran chetlarini
       to'ldiradi; asosiy video markazda contain — to'liq bo'y kesilmaydi.
       Fon nusxa ovozsiz, asosiy video bilan birga o'ynaydi/to'xtaydi va
       ko'rinishi ham unga ergashadi. */
    function makeBg(fg) {
      var bg = makeVideo(fg.src, 'ai-avatar3d-video-bg');
      bg.loop = true; bg.muted = true; bg.defaultMuted = true;
      bg.setAttribute('muted', '');
      function syncVis() { bg.style.visibility = fg.style.visibility || 'visible'; }
      if (window.MutationObserver) new MutationObserver(syncVis).observe(fg, { attributes: true, attributeFilter: ['style'] });
      fg.addEventListener('play', function () {
        syncVis();
        try { if (Math.abs(bg.currentTime - fg.currentTime) > 0.6) bg.currentTime = fg.currentTime; } catch (e) {}
        if (enabled && !document.hidden) { var pr = bg.play(); if (pr && pr.catch) pr.catch(function () {}); }
      });
      fg.addEventListener('pause', function () { bg.pause(); syncVis(); });
      syncVis();
      return bg;
    }
    var greetBg = makeBg(greetVideo);
    var talkBg = makeBg(talkVideo);
    var idleBg = makeBg(idleVideo);
    return Promise.all([
      waitCanPlay(greetVideo, 9000),
      /* Still video kelmasa ham salom videosi oxirgi kadrda to'xtab still bo'lib turadi */
      waitCanPlay(idleVideo, 9000).catch(function () { return null; }),
      /* Talking video kelmasa javobda still turadi, ovoz/subtitr ishlayveradi */
      waitCanPlay(talkVideo, 9000).catch(function () { return null; })
    ]).then(function (ready) {
      var idleReady = !!ready[1];
      var talkReady = !!ready[2];
      stage.innerHTML = '';
      if (idleReady) { stage.appendChild(idleBg); stage.appendChild(idleVideo); }
      if (talkReady) { stage.appendChild(talkBg); stage.appendChild(talkVideo); }
      stage.appendChild(greetBg);
      stage.appendChild(greetVideo);
      var greeting = false, greetingOpts = null;
      var mode = 'idle'; /* idle | greet | talk */
      function playQuiet(v) {
        if (enabled && !document.hidden) {
          var pr = v.play();
          if (pr && pr.catch) pr.catch(function () {});
        }
      }
      /* Still videoga o'tish: qimirlamasdan turadi, ovozsiz loop */
      function showIdle(play) {
        greeting = false; greetingOpts = null; mode = 'idle';
        talkVideo.pause();
        talkVideo.style.visibility = 'hidden';
        greetVideo.pause();
        greetVideo.muted = true; greetVideo.defaultMuted = true;
        greetVideo.setAttribute('muted', '');
        greetVideo.playbackRate = 1;
        if (idleReady) {
          greetVideo.style.visibility = 'hidden';
          idleVideo.style.visibility = 'visible';
          idleVideo.muted = true; idleVideo.loop = true; idleVideo.playbackRate = 1;
          if (play) playQuiet(idleVideo);
        } else {
          /* Zaxira: salom videosining oxirgi kadri muzlatilgan holda turadi */
          greetVideo.style.visibility = 'visible';
          if (greetVideo.duration && isFinite(greetVideo.duration)) {
            try { greetVideo.currentTime = Math.max(0, greetVideo.duration - 0.05); } catch (e) {}
          }
        }
      }
      /* Javob berayotganda: ovozsiz talking video (og'iz + qo'llar), loop.
         Har streaming bo'lagida qayta boshlanmaydi — faqat o'tishda o'ynaydi. */
      function showTalk() {
        if (greeting || !talkReady) return;
        if (mode === 'talk') { playQuiet(talkVideo); return; }
        mode = 'talk';
        greetVideo.pause();
        greetVideo.style.visibility = 'hidden';
        idleVideo.pause();
        idleVideo.style.visibility = 'hidden';
        talkVideo.style.visibility = 'visible';
        talkVideo.muted = true; talkVideo.defaultMuted = true;
        talkVideo.setAttribute('muted', '');
        talkVideo.loop = true; talkVideo.playbackRate = 1;
        talkVideo.style.transform = 'none';
        playQuiet(talkVideo);
      }
      function finishGreetingVideo() {
        var opts = greetingOpts;
        showIdle(true);
        if (opts && opts.onEnd) opts.onEnd();
      }
      greetVideo.addEventListener('ended', function () {
        if (greeting) finishGreetingVideo();
      });
      greetVideo.addEventListener('timeupdate', function () {
        if (greeting && greetVideo.duration && isFinite(greetVideo.duration) &&
            greetVideo.currentTime >= greetVideo.duration - 0.04) {
          finishGreetingVideo();
        }
      });
      /* Boshlanishda still turadi; salom alohida chaqiriladi */
      showIdle(true);
      return {
        setState: function (next) {
          greetVideo.playbackRate = 1;
          talkVideo.playbackRate = 1;
          idleVideo.playbackRate = 1;
          greetVideo.style.transform = 'none';
          talkVideo.style.transform = 'none';
          idleVideo.style.transform = 'none';
          if (greeting) return; /* salom videosi ustun turadi */
          /* Javob berayotganda talking, o'ylayotganda/kutayotganda still */
          if (next === 'talking') showTalk();
          else if (mode === 'talk') showIdle(true);
        },
        resize: function () {},
        resume: function () {
          if (!enabled || document.hidden) return;
          if (greeting) playQuiet(greetVideo);
          else if (mode === 'talk') playQuiet(talkVideo);
          else showIdle(true);
        },
        pause: function () {
          greetVideo.pause();
          talkVideo.pause();
          idleVideo.pause();
          if (greeting) showIdle(false);
        },
        /* 1-video: eski salom videosi boshidan, ovoz bilan (voiceOn bo'lsa);
           tugashi bilan avtomatik 2-video (still) ga o'tadi */
        playGreeting: function (withSound, opts) {
          greeting = true; greetingOpts = opts || {}; mode = 'greet';
          talkVideo.pause();
          talkVideo.style.visibility = 'hidden';
          idleVideo.pause();
          idleVideo.style.visibility = 'hidden';
          greetVideo.style.visibility = 'visible';
          greetVideo.loop = false; greetVideo.playbackRate = 1; greetVideo.volume = 1;
          greetVideo.muted = !withSound; greetVideo.defaultMuted = !withSound;
          if (withSound) greetVideo.removeAttribute('muted'); else greetVideo.setAttribute('muted', '');
          try { greetVideo.currentTime = 0; } catch (e) {}
          var pr = greetVideo.play();
          if (pr && pr.then) {
            pr.then(function () { if (greeting && greetingOpts && greetingOpts.onStart) greetingOpts.onStart(); })
              .catch(function () {
                if (!greeting) return;
                var o = greetingOpts;
                showIdle(true);
                if (o && o.onBlocked) o.onBlocked();
              });
          } else if (greetingOpts.onStart) greetingOpts.onStart();
        },
        stopGreeting: function () { if (greeting) showIdle(true); },
        greetingProgress: function () {
          /* Eski videoda ovoz ~1.25s da boshlanib ~4.4s da tugaydi */
          return Math.max(0, Math.min(1, (greetVideo.currentTime - 1.25) / 3.15));
        }
      };
    });
  }

  async function start() {
    if (started) { if (api) api.resume(); return; }
    started = true;
    showFallback(t('loading'), false);
    try {
      api = await buildVideo();
    } catch (videoErr) {
      var THREE;
      try {
        THREE = await import('three').catch(function () { return import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'); });
      } catch (e) {
        failed = true; started = false; if (enabled) showFallback(t('failed'), true); return;
      }
      if (!enabled) { started = false; return; }
      try { api = build(THREE); }
      catch (e) { failed = true; started = false; if (enabled) showFallback(t('failed'), true); return; }
    }
    if (!enabled) { started = false; if (api) api.pause(); return; }
    failed = false;
    api.setState(state, talkUntil);
    api.resume();
    if (greetingPending && enabled && !speaking) playGreeting();
  }

  function build(THREE) {
    stage.innerHTML = '';
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth <= 768 ? 1.75 : 2.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    stage.appendChild(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      if (api) api.pause();
      api = null; started = false; failed = true;
      if (enabled) showFallback(t('failed'), true);
    });

    var scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0b0b14, 11, 24);
    var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    camera.position.set(0, 0.22, 9.2);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x4b425f, 2.15));
    var key = new THREE.DirectionalLight(0xffffff, 3.5);
    key.position.set(3.6, 5.8, 5.2);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -4; key.shadow.camera.right = 4;
    key.shadow.camera.top = 5; key.shadow.camera.bottom = -4;
    key.shadow.radius = 5;
    scene.add(key);
    var rim = new THREE.DirectionalLight(0xffb7d5, 1.9); rim.position.set(-4.5, 2.6, -3.5); scene.add(rim);
    var blueFill = new THREE.PointLight(0x8fd3ff, 18, 15); blueFill.position.set(-3.2, 1.4, 3.8); scene.add(blueFill);
    var warmFill = new THREE.PointLight(0xffd9a0, 10, 13); warmFill.position.set(3.1, -0.7, 3.4); scene.add(warmFill);

    function physical(color, roughness, extra) {
      var opts = { color: color, roughness: roughness == null ? 0.5 : roughness, metalness: 0 };
      if (extra) Object.keys(extra).forEach(function (k) { opts[k] = extra[k]; });
      return new THREE.MeshPhysicalMaterial(opts);
    }
    var M = {
      skin: physical(0xffdcc7, 0.58, { clearcoat: 0.12, clearcoatRoughness: 0.7 }),
      skinShade: physical(0xf4bda4, 0.64),
      hair: physical(0x4b2a5a, 0.38, { clearcoat: 0.55, clearcoatRoughness: 0.32, sheen: 0.65, sheenColor: new THREE.Color(0xc9a0dc) }),
      hairLight: physical(0x7a4a8a, 0.34, { clearcoat: 0.65, clearcoatRoughness: 0.28, sheen: 0.8, sheenColor: new THREE.Color(0xe6c8f2) }),
      hairDark: physical(0x2e1838, 0.46, { clearcoat: 0.35, clearcoatRoughness: 0.42 }),
      black: physical(0x15151c, 0.42, { clearcoat: 0.28, clearcoatRoughness: 0.5, sheen: 0.55, sheenColor: new THREE.Color(0x777788) }),
      blackSoft: physical(0x23232d, 0.55, { sheen: 0.7, sheenColor: new THREE.Color(0x9999aa) }),
      white: physical(0xffffff, 0.38, { clearcoat: 0.22, sheen: 0.5, sheenColor: new THREE.Color(0xffffff) }),
      lace: physical(0xfff8ee, 0.62, { sheen: 0.85, sheenColor: new THREE.Color(0xffffff) }),
      blue: physical(0x1f9d63, 0.18, { clearcoat: 1, clearcoatRoughness: 0.08 }),
      cyan: physical(0x7be495, 0.16, { clearcoat: 1, clearcoatRoughness: 0.06 }),
      dark: physical(0x0d0d13, 0.28, { clearcoat: 0.7 }),
      pink: physical(0xff9eb8, 0.58, { transparent: true, opacity: 0.62 }),
      lip: physical(0xd95773, 0.34, { clearcoat: 0.75, clearcoatRoughness: 0.25 }),
      mouth: physical(0x651d30, 0.48),
      tongue: physical(0xe97b91, 0.42, { clearcoat: 0.45 }),
      gold: physical(0xd9a441, 0.24, { metalness: 0.72, clearcoat: 0.45 }),
      silver: physical(0xd8dde8, 0.2, { metalness: 0.78, clearcoat: 0.5 })
    };

    function mesh(parent, geo, mat, x, y, z, sx, sy, sz, rx, ry, rz) {
      var m = new THREE.Mesh(geo, mat);
      m.position.set(x || 0, y || 0, z || 0);
      m.scale.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
      m.rotation.set(rx || 0, ry || 0, rz || 0);
      m.castShadow = true;
      m.receiveShadow = false;
      if (parent) parent.add(m);
      return m;
    }
    function sphere(r, w, h) { return new THREE.SphereGeometry(r, w || 48, h || 32); }
    function capsule(r, len) { return new THREE.CapsuleGeometry(r, len, 12, 28); }
    function cone(r, h) { return new THREE.ConeGeometry(r, h, 32); }
    function torus(r, tube, arc) { return new THREE.TorusGeometry(r, tube, 14, 64, arc || Math.PI * 2); }
    function tube(parent, points, radius, mat) {
      var curve = new THREE.CatmullRomCurve3(points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
      return mesh(parent, new THREE.TubeGeometry(curve, 36, radius, 14, false), mat);
    }
    function bow(parent, x, y, z, scale, mat, centerMat) {
      var g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale || 1); parent.add(g);
      mesh(g, cone(0.24, 0.5), mat || M.black, -0.27, 0.02, 0, 1, 0.74, 0.42, 0, 0, Math.PI / 2 - 0.12);
      mesh(g, cone(0.24, 0.5), mat || M.black, 0.27, 0.02, 0, 1, 0.74, 0.42, 0, 0, -Math.PI / 2 + 0.12);
      mesh(g, cone(0.15, 0.42), mat || M.black, -0.16, -0.28, -0.015, 1, 1, 0.36, 0, 0, Math.PI + 0.28);
      mesh(g, cone(0.15, 0.42), mat || M.black, 0.16, -0.28, -0.015, 1, 1, 0.36, 0, 0, Math.PI - 0.28);
      mesh(g, sphere(0.13), centerMat || M.gold, 0, 0, 0.045, 1, 0.92, 0.68);
      return g;
    }

    /* Sahna: oy, yulduzlar, halqalar va pol */
    var backdrop = new THREE.Group(); scene.add(backdrop);
    var moon = mesh(backdrop, sphere(0.72, 48, 32), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }), -2.65, 2.35, -4.8);
    moon.castShadow = false;
    var haloCanvas = document.createElement('canvas'); haloCanvas.width = haloCanvas.height = 256;
    var hctx = haloCanvas.getContext('2d');
    var grad = hctx.createRadialGradient(128, 128, 8, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,240,190,.78)'); grad.addColorStop(0.32, 'rgba(255,214,150,.30)'); grad.addColorStop(1, 'rgba(255,214,150,0)');
    hctx.fillStyle = grad; hctx.fillRect(0, 0, 256, 256);
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(haloCanvas), transparent: true, depthWrite: false }));
    halo.position.copy(moon.position); halo.scale.setScalar(3.6); backdrop.add(halo);

    var starCount = 260, starPos = new Float32Array(starCount * 3);
    for (var si = 0; si < starCount; si++) {
      starPos[si * 3] = (Math.random() - 0.5) * 15;
      starPos[si * 3 + 1] = -2.6 + Math.random() * 7.4;
      starPos[si * 3 + 2] = -5.8 + Math.random() * 2.6;
    }
    var starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.035, transparent: true, opacity: 0.82, depthWrite: false }));
    backdrop.add(stars);

    var floor = mesh(scene, new THREE.CircleGeometry(2.25, 72), physical(0x171722, 0.24, { metalness: 0.18, clearcoat: 0.85, transparent: true, opacity: 0.72 }), 0, -3.08, -0.08, 1, 1, 1, -Math.PI / 2);
    floor.receiveShadow = true; floor.castShadow = false;
    [1.28, 1.72, 2.12].forEach(function (r, i) {
      var ring = mesh(scene, torus(r, 0.012 + i * 0.004), i === 1 ? M.gold : M.silver, 0, -3.065 + i * 0.004, -0.08, 1, 1, 1, Math.PI / 2);
      ring.castShadow = false;
    });

    var root = new THREE.Group(); scene.add(root);
    /* b176: Reze GLB modeli (ranglar vertex-color, normal JS'da hisoblanadi).
       Yuklanmasa procedural model zaxira bo'lib qoladi. */
    var glbRoot = new THREE.Group(); glbRoot.visible = false; scene.add(glbRoot);
    var glbBaseY = -0.58;
    import('three/addons/loaders/GLTFLoader.js').then(function (mod) {
      new mod.GLTFLoader().load('assets/luna-reze.glb?v=20261219b176', function (gltf) {
        var model = gltf.scene;
        model.traverse(function (o) {
          if (o.isMesh) {
            if (o.geometry && !o.geometry.attributes.normal) o.geometry.computeVertexNormals();
            o.castShadow = true; o.receiveShadow = false;
            if (o.material) { o.material.vertexColors = true; o.material.needsUpdate = true; }
          }
        });
        model.scale.setScalar(2.5);
        model.rotation.y = Math.PI / 2 - 0.18;
        glbRoot.add(model);
        glbRoot.position.y = glbBaseY;
        glbRoot.visible = true;
        root.visible = false;
      }, undefined, function () { /* zaxira procedural qoladi */ });
    }).catch(function () {});
    var body = new THREE.Group(); root.add(body);
    root.position.y = 0.05;
    root.scale.setScalar(0.76);

    /* Oyoqlar: tana nisbati cho'zilgan, paypoq va poshnali poyabzal */
    [-1, 1].forEach(function (side) {
      var x = 0.34 * side;
      mesh(body, capsule(0.19, 0.82), M.skin, x, -1.83, 0, 0.92, 1, 0.92, 0, 0, 0.025 * side);
      mesh(body, capsule(0.175, 0.62), M.white, x + 0.012 * side, -2.42, 0.012, 0.94, 1, 0.94);
      mesh(body, torus(0.175, 0.045), M.lace, x, -2.08, 0.015, 1, 1, 1, Math.PI / 2);
      bow(body, x, -2.1, 0.19, 0.42, M.black, M.gold);
      mesh(body, sphere(0.3), M.black, x, -2.91, 0.16, 0.78, 0.42, 1.34);
      mesh(body, new THREE.CylinderGeometry(0.055, 0.085, 0.34, 20), M.black, x, -3.02, -0.1, 1, 1, 1, 0.08 * side);
      mesh(body, torus(0.18, 0.032), M.black, x, -2.72, 0.025, 1, 1, 1, Math.PI / 2);
      mesh(body, sphere(0.07), M.gold, x, -2.72, 0.22, 1, 0.75, 0.45);
    });

    /* Ko'ylak: lathe profil, korset, qatlamli yubka va dantel */
    var bodicePts = [[0.01, 0.28], [0.42, 0.24], [0.58, 0.02], [0.55, -0.42], [0.48, -0.82], [0.58, -1.08], [0.01, -1.1]].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    var bodice = mesh(body, new THREE.LatheGeometry(bodicePts, 56), M.white, 0, -0.02, 0, 1, 1, 0.82);
    bodice.castShadow = true;
    var skirtPts = [[0.5, -0.96], [0.72, -1.14], [1.02, -1.48], [1.25, -1.86], [1.34, -2.08], [1.2, -2.12], [0.72, -2.02], [0.48, -1.78]].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    var skirt = new THREE.Group(); body.add(skirt);
    mesh(skirt, new THREE.LatheGeometry(skirtPts, 72), M.black, 0, 0, 0, 1, 1, 0.88);
    mesh(skirt, torus(1.31, 0.07), M.lace, 0, -2.07, 0, 1, 0.88, 1, Math.PI / 2);
    for (var fi = 0; fi < 18; fi++) {
      var a = fi / 18 * Math.PI * 2;
      mesh(skirt, sphere(0.13), fi % 2 ? M.lace : M.white, Math.cos(a) * 1.3, -2.1 - (fi % 2) * 0.025, Math.sin(a) * 1.14, 1.15, 0.58, 0.8);
      if (fi % 2 === 0) tube(skirt, [[Math.cos(a) * 0.58, -1.08, Math.sin(a) * 0.5], [Math.cos(a) * 0.94, -1.55, Math.sin(a) * 0.82], [Math.cos(a) * 1.25, -2.02, Math.sin(a) * 1.09]], 0.018, M.blackSoft);
    }
    mesh(body, torus(0.56, 0.065), M.gold, 0, -1.0, 0.01, 1, 0.84, 1, Math.PI / 2);
    mesh(body, sphere(0.16), M.gold, 0, -1.0, 0.5, 1.25, 0.72, 0.38);
    /* Korset bog'ichlari */
    for (var ci = 0; ci < 5; ci++) {
      var cy = -0.28 - ci * 0.16;
      mesh(body, sphere(0.03), M.dark, 0, cy, 0.52);
      
      mesh(body, sphere(0.032), M.gold, -0.22, cy - 0.05, 0.5);
      mesh(body, sphere(0.032), M.gold, 0.22, cy - 0.05, 0.5);
    }
    mesh(body, cone(0.5, 0.46), M.lace, 0, 0.13, 0.04, 1.08, 1, 0.68, Math.PI);
    bow(body, 0, -0.1, 0.58, 0.92, M.black, M.gold);
    mesh(body, sphere(0.09), M.cyan, 0, -0.1, 0.69, 0.8, 1.05, 0.45);

    /* Qo'llar: yelka + tirsak + barmoqlar */
    function makeArm(side) {
      var arm = new THREE.Group(); arm.position.set(0.58 * side, 0.02, 0.03); body.add(arm);
      mesh(arm, sphere(0.36), M.white, 0.1 * side, 0.02, 0, 1.05, 0.86, 0.94);
      mesh(arm, torus(0.29, 0.055), M.lace, 0.18 * side, -0.2, 0.02, 1, 1, 1, Math.PI / 2, 0, 0.28 * side);
      mesh(arm, capsule(0.145, 0.58), M.skin, 0.24 * side, -0.48, 0.025, 0.92, 1, 0.92, 0, 0, 0.18 * side);
      var fore = new THREE.Group(); fore.position.set(0.36 * side, -0.82, 0.04); arm.add(fore);
      mesh(fore, capsule(0.125, 0.52), M.skin, 0.07 * side, -0.3, 0.015, 0.9, 1, 0.9, 0, 0, 0.1 * side);
      mesh(fore, torus(0.145, 0.04), M.lace, 0.11 * side, -0.52, 0.025, 1, 1, 1, Math.PI / 2, 0, 0.12 * side);
      var hand = new THREE.Group(); hand.position.set(0.15 * side, -0.68, 0.05); fore.add(hand);
      mesh(hand, sphere(0.17), M.skin, 0, 0, 0, 0.82, 1.12, 0.72);
      for (var f = 0; f < 4; f++) {
        mesh(hand, capsule(0.032, 0.13), M.skin, (-0.075 + f * 0.05) * side, -0.2, 0.035, 1, 1, 1, 0.12, 0, (-0.12 + f * 0.08) * side);
      }
      mesh(hand, capsule(0.034, 0.11), M.skin, -0.13 * side, -0.08, 0.055, 1, 1, 1, 0.2, 0, 0.72 * side);
      arm.rotation.z = 0.14 * side;
      fore.rotation.z = 0.08 * side;
      return { arm: arm, fore: fore, hand: hand, side: side };
    }
    var armL = makeArm(-1), armR = makeArm(1);

    /* Bo'yin, choker va bosh */
    mesh(body, capsule(0.19, 0.3), M.skin, 0, 0.36, 0);
    mesh(body, torus(0.29, 0.052), M.black, 0, 0.42, 0.04, 1, 0.9, 1, Math.PI / 2);
    mesh(body, torus(0.09, 0.018), M.silver, 0, 0.3, 0.34, 1, 1, 1, 0.25); mesh(body, sphere(0.035), M.silver, 0, 0.42, 0.33);
    var head = new THREE.Group(); head.position.set(0, 1.28, 0); body.add(head);
    mesh(head, sphere(0.9), M.skin, 0, 0.02, 0, 0.9, 1.02, 0.88);
    mesh(head, sphere(0.48), M.skin, 0, -0.52, 0.18, 0.82, 0.72, 0.72);
    mesh(head, cone(0.28, 0.42), M.skin, 0, -0.78, 0.3, 0.9, 1, 0.62, Math.PI);
    mesh(head, sphere(0.3), M.skin, -0.8, -0.1, 0.02, 0.38, 0.68, 0.48);
    mesh(head, sphere(0.3), M.skin, 0.8, -0.1, 0.02, 0.38, 0.68, 0.48);
    mesh(head, sphere(0.07), M.gold, -0.84, -0.38, 0.08, 0.65, 1.25, 0.45);
    mesh(head, sphere(0.07), M.gold, 0.84, -0.38, 0.08, 0.65, 1.25, 0.45);

    /* Soch: hajmli orqa qatlam, alohida tolalar va uzun ikki dum */
    var hair = new THREE.Group(); head.add(hair);
    mesh(hair, sphere(0.98), M.hair, 0, 0.3, -0.2, 0.98, 0.94, 0.94);
    mesh(hair, sphere(0.76), M.hairLight, 0, 0.68, 0.28, 1.08, 0.58, 0.74);
    mesh(hair, sphere(0.82), M.hairDark, 0, -0.22, -0.48, 0.94, 1.18, 0.62);
    for (var bi = 0; bi < 9; bi++) {
      var bx = -0.64 + bi * 0.16;
      var bl = 0.58 + (bi % 3) * 0.13;
      mesh(hair, cone(0.17, bl), bi % 2 ? M.hair : M.hairLight, bx, 0.56 - bl * 0.18, 0.68 - Math.abs(bx) * 0.12, 1, 1, 0.52, Math.PI - 0.08, 0, bx * 0.34);
    }
    tube(hair, [[-0.1, 0.98, 0.42], [0.08, 1.22, 0.34], [0.34, 1.18, 0.2]], 0.045, M.hairLight);
    tube(hair, [[0.02, 1.0, 0.4], [-0.18, 1.2, 0.3], [-0.4, 1.1, 0.16]], 0.038, M.hair);
    var tails = [];
    [-1, 1].forEach(function (side) {
      var tail = new THREE.Group(); tail.position.set(0.8 * side, 0.52, -0.1); tail.scale.set(1, 0.42, 1); hair.add(tail); tails.push(tail);
      for (var strand = 0; strand < 4; strand++) {
        var off = (strand - 1.5) * 0.13;
        tube(tail, [
          [off * side, 0.02, -0.04 + strand * 0.035],
          [(0.28 + off) * side, -0.72, -0.1 + strand * 0.03],
          [(0.42 + off * 0.7) * side, -1.52, -0.16 + strand * 0.025],
          [(0.36 + off * 0.45) * side, -2.28, -0.2 + strand * 0.02],
          [(0.48 + off * 0.25) * side, -2.92, -0.22]
        ], 0.155 - strand * 0.012, strand % 2 ? M.hairDark : (strand === 1 ? M.hairLight : M.hair));
      }
      for (var curl = 0; curl < 7; curl++) {
        mesh(tail, sphere(0.3 - curl * 0.018), curl % 2 ? M.hair : M.hairLight,
          (0.24 + Math.sin(curl * 1.35) * 0.1) * side, -0.42 - curl * 0.36, -0.08 - curl * 0.018,
          0.88, 1.22, 0.84, 0, 0, Math.sin(curl * 1.2) * 0.16 * side);
      }
      mesh(tail, cone(0.24, 0.72), M.hair, 0.5 * side, -3.08, -0.22, 1, 1, 0.78, Math.PI, 0, 0.1 * side);
      bow(tail, 0.02 * side, 0.12, 0.36, 0.82, M.black, M.gold);
      tube(hair, [[0.72 * side, 0.28, 0.48], [0.82 * side, -0.34, 0.52], [0.74 * side, -0.96, 0.42], [0.84 * side, -1.34, 0.3]], 0.13, M.hair);
      tube(hair, [[0.62 * side, 0.34, 0.56], [0.7 * side, -0.2, 0.6], [0.63 * side, -0.78, 0.5]], 0.075, M.hairLight);
    });

    /* Yuz: katta qatlamli ko'zlar, kipriklar, qosh, burun, lab */
    var eyes = [], pupils = [];
    [-1, 1].forEach(function (side) {
      var x = 0.34 * side;
      var eye = new THREE.Group(); eye.position.set(x, 0.02, 0.76); head.add(eye); eyes.push(eye);
      mesh(eye, sphere(0.205), M.white, 0, 0, 0, 0.84, 1.28, 0.34);
      var pupil = new THREE.Group(); pupil.position.z = 0.055; eye.add(pupil); pupils.push(pupil);
      mesh(pupil, sphere(0.145), M.blue, 0, -0.018, 0, 0.84, 1.28, 0.3);
      mesh(pupil, sphere(0.105), M.cyan, 0, -0.055, 0.035, 0.82, 1.12, 0.28);
      mesh(pupil, sphere(0.068), M.dark, 0, -0.012, 0.07, 0.8, 1.3, 0.28);
      mesh(pupil, sphere(0.042), M.white, -0.04, 0.085, 0.105, 1, 1, 0.35);
      mesh(pupil, sphere(0.022), M.white, 0.05, -0.085, 0.105, 1, 1, 0.35);
      mesh(pupil, sphere(0.014), M.white, 0.018, 0.035, 0.11, 1, 1, 0.35);
      var lash = mesh(eye, torus(0.185, 0.032, Math.PI), M.dark, 0, 0.1, 0.075, 0.94, 0.76, 1);
      lash.castShadow = false;
      for (var li = 0; li < 4; li++) {
        mesh(eye, cone(0.025, 0.16), M.dark, side * (0.1 + li * 0.045), 0.18 + li * 0.018, 0.09, 1, 1, 0.55, 0, 0, side * (0.75 + li * 0.18));
      }
      var brow = mesh(head, torus(0.18, 0.02, Math.PI * 0.68), M.hairDark, x, 0.36, 0.78, 1, 0.52, 1, 0, 0, side < 0 ? 0.32 : Math.PI - 0.32 - Math.PI * 0.68);
      brow.castShadow = false;
    });
    mesh(head, sphere(0.052), M.skinShade, 0, -0.2, 0.84, 0.68, 1.12, 0.52);
    mesh(head, sphere(0.18), M.pink, -0.53, -0.31, 0.68, 1.18, 0.52, 0.2);
    mesh(head, sphere(0.18), M.pink, 0.53, -0.31, 0.68, 1.18, 0.52, 0.2);
    var mouth = new THREE.Group(); mouth.position.set(0, -0.47, 0.79); head.add(mouth);
    var mouthInner = mesh(mouth, sphere(0.115), M.mouth, 0, 0, 0, 1.12, 0.4, 0.28);
    var tongue = mesh(mouth, sphere(0.075), M.tongue, 0, -0.045, 0.025, 1.05, 0.42, 0.3);
    mesh(mouth, torus(0.108, 0.027, Math.PI), M.lip, 0, 0.018, 0.028, 1.16, 0.62, 1);
    mesh(mouth, torus(0.098, 0.025, Math.PI), M.lip, 0, -0.027, 0.028, 1.13, 0.58, 1, 0, 0, Math.PI);

    /* Uchqunlar va yurakchalar */
    var sparkles = [];
    for (var pi = 0; pi < 26; pi++) {
      var mat = pi % 4 === 0 ? M.cyan : (pi % 3 ? M.gold : M.white);
      var s = mesh(scene, new THREE.OctahedronGeometry(0.035 + (pi % 4) * 0.014), mat,
        Math.sin(pi * 2.37) * (1.45 + (pi % 5) * 0.24), -2.45 + (pi % 11) * 0.52, -1.15 + (pi % 4) * 0.34);
      s.castShadow = false;
      s.userData = { phase: pi * 0.71, baseY: s.position.y, baseX: s.position.x };
      sparkles.push(s);
    }

    var targetRotY = 0, rotY = 0, targetRotX = 0, rotX = 0, dragging = false, lastX = 0, lastY = 0;
    var pointerX = 0, pointerY = 0, pointerSeen = false;
    stage.addEventListener('pointerdown', function (e) {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    });
    stage.addEventListener('pointermove', function (e) {
      var r = stage.getBoundingClientRect();
      pointerSeen = true;
      pointerX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      pointerY = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
      if (!dragging) return;
      targetRotY = Math.max(-0.85, Math.min(0.85, targetRotY + (e.clientX - lastX) * 0.008));
      targetRotX = Math.max(-0.16, Math.min(0.16, targetRotX + (e.clientY - lastY) * 0.004));
      lastX = e.clientX; lastY = e.clientY;
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (name) {
      stage.addEventListener(name, function () { dragging = false; });
    });

    function resize() {
      var w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      if (camera.aspect < 0.62) { camera.position.set(0, 0.3, 11.1); root.scale.setScalar(0.7); root.position.y = 0.34; }
      else if (camera.aspect < 0.92) { camera.position.set(0, 0.24, 9.8); root.scale.setScalar(0.74); root.position.y = 0.2; }
      else if (camera.aspect < 1.38) { camera.position.set(0, 0.18, 8.9); root.scale.setScalar(0.78); root.position.y = 0.06; }
      else { camera.position.set(0, 0.14, 8.15); root.scale.setScalar(0.8); root.position.y = 0; }
      camera.lookAt(0, -0.08, 0);
      camera.updateProjectionMatrix();
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
    window.addEventListener('resize', resize);
    resize();

    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var currentState = 'idle', currentTalkUntil = 0, blinkAt = performance.now() + 1700, blinkUntil = 0;
    var running = false;
    function lerpAngle(obj, prop, target, amount) { obj[prop] += (target - obj[prop]) * amount; }
    function frame(now) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      var time = now * 0.001;
      var talking = currentState === 'talking' && now < currentTalkUntil;
      var thinking = currentState === 'thinking';
      if (currentState === 'talking' && !talking) { currentState = baseState; state = baseState; if (statusEl) statusEl.textContent = t(baseState); }
      var amp = reduced ? 0.16 : 1;
      var wave = !thinking && !talking && (time % 11) > 8.7 && (time % 11) < 10.25;

      body.position.y = Math.sin(time * (thinking ? 2.7 : 1.65)) * 0.045 * amp;
      body.rotation.z = Math.sin(time * 1.08) * 0.018 * amp;
      body.rotation.y = Math.sin(time * 0.62) * 0.025 * amp;
      skirt.rotation.y = Math.sin(time * 1.25) * 0.035 * amp;
      skirt.scale.x = skirt.scale.z = 1 + Math.sin(time * 1.65) * 0.008 * amp;
      head.rotation.z = (thinking ? -0.1 : Math.sin(time * 0.82) * 0.035) * amp;
      head.rotation.x = (thinking ? -0.07 : talking ? Math.sin(time * 7.2) * 0.026 : Math.sin(time * 1.02) * 0.018) * amp;
      head.rotation.y = (dragging ? 0 : (pointerSeen ? pointerX * 0.14 : Math.sin(time * 0.48) * 0.055) + (thinking ? Math.sin(time * 1.55) * 0.07 : 0)) * amp;
      pupils.forEach(function (p) {
        p.position.x += (((pointerSeen ? pointerX * 0.035 : 0)) - p.position.x) * 0.08;
        p.position.y += (((pointerSeen ? -pointerY * 0.025 : 0) + (thinking ? 0.025 : 0)) - p.position.y) * 0.08;
      });
      tails[0].rotation.z = Math.sin(time * 1.55) * 0.05 * amp;
      tails[1].rotation.z = -Math.sin(time * 1.55 + 0.55) * 0.05 * amp;
      tails[0].rotation.x = Math.sin(time * 1.18) * 0.025 * amp;
      tails[1].rotation.x = Math.sin(time * 1.18 + 0.8) * 0.025 * amp;

      lerpAngle(armL.arm.rotation, 'z', -0.15 + Math.sin(time * 1.55) * 0.065 * amp, 0.08);
      lerpAngle(armL.arm.rotation, 'x', Math.sin(time * 1.22) * 0.055 * amp, 0.08);
      lerpAngle(armL.fore.rotation, 'z', -0.1 + Math.sin(time * 1.8) * 0.05 * amp, 0.08);
      lerpAngle(armL.fore.rotation, 'x', -0.08 + Math.cos(time * 1.3) * 0.05 * amp, 0.08);
      if (thinking) {
        lerpAngle(armR.arm.rotation, 'z', 0.72, 0.075);
        lerpAngle(armR.arm.rotation, 'x', -0.32, 0.075);
        lerpAngle(armR.fore.rotation, 'z', 1.72, 0.075);
        lerpAngle(armR.fore.rotation, 'x', -0.55, 0.075);
      } else if (talking) {
        lerpAngle(armR.arm.rotation, 'z', 0.38 + Math.sin(time * 5.8) * 0.15 * amp, 0.16);
        lerpAngle(armR.arm.rotation, 'x', -0.3 + Math.cos(time * 5.1) * 0.11 * amp, 0.16);
        lerpAngle(armR.fore.rotation, 'z', 0.42 + Math.sin(time * 6.7) * 0.18 * amp, 0.16);
        lerpAngle(armR.fore.rotation, 'x', -0.28 + Math.cos(time * 6.1) * 0.1 * amp, 0.16);
      } else if (wave) {
        lerpAngle(armR.arm.rotation, 'z', 2.48, 0.1);
        lerpAngle(armR.arm.rotation, 'x', -0.12, 0.1);
        lerpAngle(armR.fore.rotation, 'z', 0.42 + Math.sin(time * 10.5) * 0.42 * amp, 0.22);
        lerpAngle(armR.fore.rotation, 'x', -0.08, 0.1);
      } else {
        lerpAngle(armR.arm.rotation, 'z', 0.15 + Math.sin(time * 1.55 + 1) * 0.065 * amp, 0.08);
        lerpAngle(armR.arm.rotation, 'x', Math.sin(time * 1.22 + 1) * 0.055 * amp, 0.08);
        lerpAngle(armR.fore.rotation, 'z', 0.1 + Math.sin(time * 1.8 + 1) * 0.05 * amp, 0.08);
        lerpAngle(armR.fore.rotation, 'x', -0.08 + Math.cos(time * 1.3 + 1) * 0.05 * amp, 0.08);
      }

      if (now > blinkAt) { blinkUntil = now + 125; blinkAt = now + 2100 + Math.random() * 2600; }
      var eyeScale = now < blinkUntil ? 0.08 : 1;
      eyes.forEach(function (eye) { eye.scale.y += (eyeScale - eye.scale.y) * 0.55; });
      var mouthOpen = talking ? 0.58 + Math.abs(Math.sin(time * 13.2) * 0.72 + Math.sin(time * 7.1) * 0.34) : 0.4;
      mouthInner.scale.y += (mouthOpen - mouthInner.scale.y) * 0.45;
      tongue.position.y += ((talking ? -0.065 : -0.045) - tongue.position.y) * 0.3;
      mouth.scale.x = talking ? 1 + Math.sin(time * 8.8) * 0.045 : 1;

      sparkles.forEach(function (s) {
        s.rotation.y += 0.026 * amp; s.rotation.x += 0.013 * amp;
        s.position.y = s.userData.baseY + Math.sin(time * 1.45 + s.userData.phase) * 0.09 * amp;
        s.position.x = s.userData.baseX + Math.cos(time * 0.9 + s.userData.phase) * 0.045 * amp;
      });
      stars.rotation.z = Math.sin(time * 0.035) * 0.012 * amp;
      halo.material.opacity = 0.82 + Math.sin(time * 1.25) * 0.1 * amp;
      if (!dragging) {
        targetRotY += (((pointerSeen ? pointerX * 0.13 : Math.sin(time * 0.42) * 0.035)) - targetRotY) * 0.012;
        targetRotX += (((pointerSeen ? pointerY * 0.035 : 0)) - targetRotX) * 0.012;
      }
      rotY += (targetRotY - rotY) * 0.085;
      rotX += (targetRotX - rotX) * 0.085;
      root.rotation.y = rotY;
      root.rotation.x = rotX;
      if (glbRoot.visible) {
        glbRoot.position.y = glbBaseY + Math.sin(time * (thinking ? 2.7 : 1.65)) * 0.05 * amp + (talking ? Math.abs(Math.sin(time * 6.4)) * 0.045 * amp : 0);
        glbRoot.rotation.y = rotY + Math.sin(time * 0.55) * 0.045 * amp + (thinking ? Math.sin(time * 1.4) * 0.06 * amp : 0);
        glbRoot.rotation.x = rotX + (thinking ? -0.045 : talking ? Math.sin(time * 7.2) * 0.02 : 0) * amp;
        glbRoot.rotation.z = Math.sin(time * 1.08) * 0.02 * amp;
        var gs = camera.aspect < 0.62 ? 0.92 : camera.aspect < 0.92 ? 0.97 : 1;
        glbRoot.scale.setScalar(gs);
      }
      renderer.render(scene, camera);
    }
    return {
      setState: function (next, until) { currentState = next || 'idle'; currentTalkUntil = until || 0; },
      resize: resize,
      resume: function () { if (!running && enabled && !document.hidden) { running = true; resize(); raf = requestAnimationFrame(frame); } },
      pause: function () { running = false; cancelAnimationFrame(raf); }
    };
  }

  document.addEventListener('visibilitychange', function () {
    if (!api) return;
    if (document.hidden) {
      api.pause();
      if (greetingActive) { greetingActive = false; speaking = false; setState(baseState); }
    } else if (enabled) api.resume();
  });
  refreshLabels();
  applyEnabled();
})();
