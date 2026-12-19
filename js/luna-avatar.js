/* b213: kub tugmasi hamma joydan olib tashlandi — anime rejimiga Luna logosini bosib kiriladi, chiqish telefonda qizil qo'ng'iroq tugmasi, desktopda Esc orqali; b211: telefon/planshet portretida alohida 9:16 vertikal videolar, kompyuterda 16:9 keng videolar; b210: salom mikrofon ochilishini kutadi, qayta urinishlar jimlikda ochiladi, voiceAudio pauza qilinadi, xatoda aniq diag (ruxsat/qurilma/ilova) ko'rinadi; b209: yangi yil videosi — archalar/chiroqlar/qor fonida salom (ovoz 0.9-6.0s), talking va idle ham xuddi shu yangi yil kadrida; b208: mikrofon oqimi kub bosilgan harakatda ochilib salom/TTS davomida YOPILMAY saqlanadi (track.enabled=false), tinglashda yoqiladi; salomdan keyin kechikish; WebRTC ovoz constraints; oxirgi zaxira — native audio fayl yozish (capture) + server STT; b207: NotReadableError chuqur tuzatish — holatda versiya ko'rinadi (b213), eski SW/kesh tozalanadi, mikrofon oldidan video/TTS pauza, har audio qurilma alohida sinaladi, bo'lmasa SpeechRecognition zaxira yo'li; b206: NotReadableError — bitta getUserMedia (navbat+generation), salom/TTS ovozi paytida oqim ochiq turmaydi, recorder clone oqimda, clone faqat onstop dan keyin yopiladi, AudioContext qayta ishlatiladi, xatoda constraints yengillashib qayta urinadi; b205: telefon auto-listen faqat MediaRecorder+server STT (SpeechRecognition qayta ochilib kubni qizil/oq miltillatmaydi), mikrofon oqimi suhbat davomida bitta, VAD ovozga moslashib ketmaydi, jim yozuv ham tekshiruv uchun serverga boradi; b204: telefonda holat/xato doim ko‘rinadi, VAD sezgir, qotish watchdog; b203: PWA ichida SpeechRecognition ishlamasa MediaRecorder + server STT (/api/stt), sahna yuklanishi qotmaydi (kadr darhol ko'rinadi); b202: mikrofon ruxsati — kub bosilganda (harakat ichida) ruxsat olinadi, xato bo'lsa qotib qolmaydi, ekranni bosish qayta ochadi, eski yozuv tugamasdan yangisi ochilmaydi; b201: telefonda real-time suhbat — tepada faqat kub, pastda qizil qo'ng'iroq tugatish tugmasi, mikrofon tugmasi yo'q, Luna o'zi tinglab/gapirib turadi; b200: eski 3D GLB/procedural zaxira butunlay olib tashlandi; b199: xira fon chetlarni to'ldiradi, Luna markazda to'liq bo'y; b198: to'liq bo'y kesilmaydigan kadr (contain); b197: bosh kesilmaydigan kadr; b196: bir xil video kadri, identity savolida 1-video; b195: mikrofon faqat tugma bosilganda; Luna band/xato holati telefonda ham ko'rinadi */
(function () {
  'use strict';
  var panel = document.getElementById('aiAvatar3d');
  var stage = document.getElementById('aiAvatar3dStage');
  var entries = document.querySelectorAll('.luna-anime-entry');
  var statusEl = document.getElementById('aiAvatar3dStatus');
  var messages = document.getElementById('aiMessages');
  if (!panel || !stage) return;

  var LABELS = {
    uz: { title: 'Luna 3D', idle: 'Tayyor', thinking: "O'ylanyapti", talking: 'Gapiryapti', hint: 'Esc — chiqish', show: "To'liq ekran anime rejimini ochish", hide: 'Anime rejimidan chiqish', loading: 'Anime sahnasi yuklanyapti...', failed: "Anime sahnasi yuklanmadi. Internetni tekshirib, qayta urining.", retry: 'Qayta urinish', voiceOn: "Ovozni o'chirish", voiceOff: 'Ovozni yoqish', mic: 'Mikrofon bilan gapirish', listening: 'Eshityapman', micNo: 'Mikrofon bu brauzerda ishlamaydi', micDenied: "Mikrofonga ruxsat berilmadi. Brauzer sozlamalaridan ruxsat bering.", micNoSpeech: 'Ovoz eshitilmadi, yana urinib ko\'ring', busy: "Luna o'ylanyapti, biroz kuting", confirmWait: 'Avval tasdiqlash kartasidagi tugmani bosing', hangup: "Qo'ng'iroqni tugatish", micTap: "Mikrofon ochilmadi. Ekranni bir marta bosing — Luna tinglay boshlaydi.", micBusy: "Mikrofon band ekan, qayta urinayapman...", sttWait: "Ovoz matnga aylanyapti...", speakNow: 'Gapiring — eshityapman', heard: 'Ovoz eshitildi...', sttError: 'Ovoz xatosi', noVoice: 'Ovoz kelmayapti. Yaqinroq gapiring yoki ekranni bosing.', waiting: 'Kutilyapti...' },
    ru: { title: 'Luna 3D', idle: 'Готова', thinking: 'Думает', talking: 'Говорит', hint: 'Esc — выйти', show: 'Открыть полноэкранный аниме-режим', hide: 'Выйти из аниме-режима', loading: 'Аниме-сцена загружается...', failed: 'Аниме-сцена не загрузилась. Проверьте интернет и попробуйте снова.', retry: 'Повторить', voiceOn: 'Выключить голос', voiceOff: 'Включить голос', mic: 'Говорить в микрофон', listening: 'Слушаю', micNo: 'Микрофон не работает в этом браузере', micDenied: 'Нет доступа к микрофону. Разрешите его в настройках браузера.', micNoSpeech: 'Голос не услышан, попробуйте ещё раз', busy: 'Луна думает, подождите немного', confirmWait: 'Сначала нажмите кнопку на карточке подтверждения', hangup: 'Завершить звонок', micTap: 'Микрофон не открылся. Коснитесь экрана один раз — Луна начнёт слушать.', micBusy: 'Микрофон занят, пробую ещё раз...', sttWait: 'Преобразую голос в текст...', speakNow: 'Говорите — слушаю', heard: 'Голос услышан...', sttError: 'Ошибка голоса', noVoice: 'Голос не поступает. Говорите ближе или коснитесь экрана.', waiting: 'Ожидание...' },
    en: { title: 'Luna 3D', idle: 'Ready', thinking: 'Thinking', talking: 'Talking', hint: 'Esc to exit', show: 'Open full-screen anime mode', hide: 'Exit anime mode', loading: 'Loading anime scene...', failed: 'The anime scene could not load. Check your connection and try again.', retry: 'Try again', voiceOn: 'Mute voice', voiceOff: 'Unmute voice', mic: 'Speak with microphone', listening: 'Listening', micNo: 'Microphone is not supported in this browser', micDenied: 'Microphone access was denied. Allow it in your browser settings.', micNoSpeech: 'No speech heard, please try again', busy: 'Luna is thinking, please wait', confirmWait: 'First tap a button on the confirmation card', hangup: 'End call', micTap: 'Microphone did not open. Tap the screen once — Luna will start listening.', micBusy: 'Microphone is busy, retrying...', sttWait: 'Converting voice to text...', speakNow: 'Speak — I am listening', heard: 'Voice heard...', sttError: 'Voice error', noVoice: 'No voice is coming through. Speak closer or tap the screen.', waiting: 'Waiting...' }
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
  /* b211: eski service worker/kesh eski JSni ushlab qolmasin */
  try {
    if (localStorage.getItem('cludeLunaBuild') !== 'b213') {
      localStorage.setItem('cludeLunaBuild','b213');
      var hadController = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
      var jobs=[];
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.unregister();}));}));
      if (window.caches && caches.keys) jobs.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k);}));}));
      if (jobs.length) Promise.all(jobs).then(function(){ if(hadController) location.reload(); }).catch(function(){});
    }
  } catch(e) {}
  var api = null;
  var voiceOn = true;
  try { voiceOn = localStorage.getItem('cludeLunaVoice') !== 'off'; } catch (e) {}
  var speaking = false;
  var listening = false;
  var busyThinking = false;
  var callActive = false; /* b201: telefon real-time suhbat (qo'ng'iroq) rejimi */
  var autoTimer = 0;
  var identityTurn = false;
  var callStatusText = '', callStatusTimer = 0, lastVoiceError = '';
  function setCallStatus(text, sticky) {
    callStatusText = text ? (text + ' • b213') : '';
    var el = document.getElementById('aiLunaCallStatus');
    if (el) { el.textContent = callStatusText; el.classList.toggle('show', !!(enabled && callActive && callStatusText)); }
    clearTimeout(callStatusTimer);
    if (callStatusText && !sticky) callStatusTimer = setTimeout(function(){ if(callActive && !listening && !speaking) setCallStatus(t('waiting')); }, 7000);
  } /* 'sen kimsan' kabi savolda talking emas, 1-salom videosi */

  function refreshLabels() {
    var title = panel.querySelector('.ai-avatar3d-title');
    var hint = panel.querySelector('.ai-avatar3d-hint');
    if (title) title.textContent = t('title');
    if (hint) hint.textContent = t('hint');
    if (statusEl) statusEl.textContent = t(state);
    entries.forEach(function (entry) {
      entry.title = enabled ? t('hide') : t('show');
      entry.setAttribute('aria-label', entry.title);
      entry.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      entry.classList.toggle('active', enabled);
    });
    var vb = document.getElementById('aiAvatarVoiceBtn');
    if (vb) { vb.title = voiceOn ? t('voiceOn') : t('voiceOff'); vb.setAttribute('aria-label', vb.title); vb.classList.toggle('off', !voiceOn); }
    var mb = document.getElementById('aiMicBtn');
    if (mb) { mb.title = listening ? t('listening') : busyThinking ? t('busy') : t('mic'); mb.setAttribute('aria-label', mb.title); mb.classList.toggle('listening', listening); mb.classList.toggle('thinking', !!(busyThinking && !listening)); }
    var hb = document.getElementById('aiLunaHangupBtn');
    if (hb) { hb.title = t('hangup'); hb.setAttribute('aria-label', hb.title); hb.classList.toggle('listening', listening); }
    if (listening && statusEl) statusEl.textContent = t('listening');
    var cs=document.getElementById('aiLunaCallStatus'); if(cs){cs.classList.toggle('show',!!(enabled&&callActive&&callStatusText)); if(callStatusText)cs.textContent=callStatusText;}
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
    /* Javob ovozsiz tugasa ham (xato/matn) suhbat tinglashga qaytadi */
    if (state === 'idle' && !speaking && !greetingActive) scheduleAutoListen(700);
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
    scheduleAutoListen(900); /* b211: audio-focus bo'shashi uchun kechikish */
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
    scheduleAutoListen(1200); /* b211: salom ovozi tugagach audio-focus bo'shashini kutamiz */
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
    if (!api.playGreeting) return;
    greetingPending = false;
    stopMic(true);
    greetingActive = true; speaking = true;
    setCallStatus(t('talking'));
    setTimeout(function(){ if(greetingActive){ lastVoiceError='greeting_timeout'; finishGreeting(); } }, 11000);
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
    if (!voiceOn) { speaking = false; setState(baseState); scheduleAutoListen(350); return; }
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
    setCallStatus(text, true);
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

  /* b201: Telefonda real-time suhbat — mikrofon tugmasi yo'q, Luna
     salom/javobdan keyin o'zi tinglaydi, gap tugashi bilan yuboradi,
     javobni ovoz bilan aytadi va yana tinglaydi. Pastdagi qizil
     qo'ng'iroq tugmasi suhbatni tugatib anime rejimidan chiqaradi.
     Desktopda (chapda chat) mikrofon avvalgidek faqat tugma bilan. */
  function isPhoneAnime() {
    try { return window.matchMedia('(max-width:1024px),(hover:none) and (pointer:coarse) and (max-width:1366px)').matches; }
    catch (e) { return false; }
  }
  function scheduleAutoListen(delay) {
    clearTimeout(autoTimer);
    if (!enabled || !callActive || !isPhoneAnime() || micDenied) return;
    autoTimer = setTimeout(function () {
      if (!enabled || !callActive || !isPhoneAnime() || micDenied || document.hidden) return;
      if (speaking || greetingActive) { setCallStatus(t('talking')); scheduleAutoListen(900); return; }
      if (listening || recognition || recorder) return;
      if (greetingPending || busyThinking || confirmPending()) { setCallStatus(busyThinking?t('thinking'):t('waiting')); scheduleAutoListen(800); return; }
      startMic(true);
    }, delay || 400);
  }
  var recognition = null, micSeq = 0, micTimer = 0;
  var micDenied = false;
  var micRetryCount = 0;      /* b202: ruxsat/band xatosida cheklangan qayta urinish */
  var micLangIdx = 0;         /* b202: uz-UZ ishlamasa ru-RU, keyin en-US */
  var micStoppingUntil = 0;   /* b202: eski yozuv yopilmasdan yangisi ochilmaydi */
  var micTapArmed = false;    /* b202: ekranni bosish mikrofonni qayta ochadi */
  var recorder = null, recStream = null, recCtx = null, recSrc = null, recRaf = 0, recDiscard = false;
  var micStream = null, micStreamPromise = null, silentSttCount = 0; /* b205: bitta oqim */
  var useRecorder = false;    /* b203: PWA/SR yo'q bo'lsa yozib server STT'ga yuboriladi */
  function isStandalonePwa() {
    try { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }
    catch (e) { return false; }
  }
  function micLangs() {
    return lang() === 'ru' ? ['ru-RU', 'en-US'] : lang() === 'en' ? ['en-US', 'ru-RU'] : ['uz-UZ', 'ru-RU', 'en-US'];
  }
  /* Ruxsat keyin berilsa (sozlamalardan) o'zi sezib tinglashni davom ettiradi */
  try {
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'microphone' }).then(function (perm) {
        perm.onchange = function () {
          if (perm.state === 'granted') { micDenied = false; micRetryCount = 0; hideNotice(); scheduleAutoListen(400); }
        };
      }).catch(function () {});
    }
  } catch (e) {}
  /* b202: Kub bosilgan harakat ichida mikrofon ruxsatini olamiz.
     Ilgari tinglash salom videosidan keyin, harakatsiz boshlanardi —
     Android Chrome ruxsat berilgan bo'lsa ham 'not-allowed' qaytarib,
     xato qotib qolardi (telefonda qayta bosadigan mikrofon tugmasi yo'q). */
  var micStreamGen = 0; /* b206: eski so'rov kech kelsa oqimi darhol yopiladi */
  function stopStreamTracks(stream) {
    if (stream) { try { stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} }); } catch (e) {} }
  }
  function getMicStream() {
    if (micStream) {
      var live = micStream.getAudioTracks().some(function (tr) { return tr.readyState === 'live'; }); /* b211: track o'chiq bo'lsa ham oqim tirik */
      if (live) return Promise.resolve(micStream);
      stopStreamTracks(micStream); micStream = null; /* o'lik oqim yopilmasdan yangisi ochilmaydi */
    }
    if (micStreamPromise) return micStreamPromise; /* bitta getUserMedia — parallel so'rov yo'q */
    var gen = ++micStreamGen;
    /* b206: NotReadableError ko'pincha constraints/audio-focus to'qnashuvidan.
       Tartib: sifatli (ideal) -> oddiy audio:true -> ishlovsiz.
       Har urinish orasida pauza: oldingi oqim Androidda to'liq yopilishi kerak. */
    /* b211: mikrofon ochilishidan oldin ovoz chiqarayotgan hamma narsa pauza —
       Androidda video/TTS audio-focusi mikrofonni NotReadableError qiladi */
    /* b211: ovoz chiqarayotgan hamma narsa pauza — voiceAudio DOMda yo'q,
       shuning uchun alohida pauza qilinadi (jim prime ham mikrofon ochilishiga xalal berardi) */
    function pauseOutput() {
      try { document.querySelectorAll('video,audio').forEach(function(v){ if(!v.muted && !speaking && !greetingActive){ try{v.pause();}catch(e){} } }); } catch(e) {}
      try { if (voiceAudio && !speaking && !voiceAudio.paused) voiceAudio.pause(); } catch(e) {}
      try { if (window.speechSynthesis && !speaking) speechSynthesis.cancel(); } catch(e) {}
    }
    /* b211: qayta urinish salom/TTS ovozi paytida ochilmaydi — avval jimlik kutiladi.
       Ilgari pauza faqat birinchi urinishdan oldin qilinardi, keyingi urinishlar
       salom videosi ovozi bilan to'qnashib yana NotReadableError berardi. */
    function waitQuiet() {
      return new Promise(function (resolve) {
        var deadline = Date.now() + 14000;
        (function check() {
          if ((!speaking && !greetingActive) || Date.now() > deadline || !enabled) { resolve(); return; }
          setTimeout(check, 400);
        })();
      });
    }
    var attempts = [
      { audio: { echoCancellation: { ideal: true }, noiseSuppression: { ideal: true }, autoGainControl: { ideal: true }, channelCount: { ideal: 1 } } },
      { audio: true },
      { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }
    ];
    function tryAt(i) {
      return waitQuiet().then(function () { pauseOutput(); return navigator.mediaDevices.getUserMedia(attempts[i]); }).catch(function (err) {
        var name = String(err && err.name || '');
        var retryable = name === 'NotReadableError' || name === 'AbortError' || name === 'OverconstrainedError' || name === 'TrackStartError';
        if (!retryable || i >= attempts.length - 1) throw err;
        return new Promise(function (res) { setTimeout(res, 1400); }).then(function () { return tryAt(i + 1); });
      });
    }
    micStreamPromise = tryAt(0).catch(function (err) {
      var name = String(err && err.name || '');
      if (name !== 'NotReadableError' && name !== 'AbortError' && name !== 'TrackStartError') throw err;
      if (!navigator.mediaDevices.enumerateDevices) throw err;
      /* b211: ruxsatdan keyin deviceId'lar ko'rinadi — har qurilmani alohida sinaymiz */
      return navigator.mediaDevices.enumerateDevices().then(function (devs) {
        var ids = (devs || []).filter(function (d) { return d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications'; })
          .map(function (d) { return d.deviceId; });
        if (!ids.length) throw err;
        attempts = ids.map(function (id) { return { audio: { deviceId: { exact: id } } }; });
        return tryAt(0);
      });
    }).then(function (stream) {
      micStreamPromise = null;
      if (gen !== micStreamGen) { stopStreamTracks(stream); throw new Error('mic_released'); }
      micStream = stream;
      stream.getAudioTracks().forEach(function (tr) {
        tr.onended = function () { if (micStream === stream) micStream = null; };
      });
      return stream;
    }).catch(function (err) { micStreamPromise = null; throw err; });
    return micStreamPromise;
  }
  function releaseMicStream() {
    micStreamGen++; /* kutilayotgan so'rov kelsa oqimi yopiladi, saqlanmaydi */
    stopStreamTracks(micStream);
    micStream = null; silentSttCount = 0;
    /* micStreamPromise ataylab null qilinmaydi: parallel getUserMedia ochilmasin */
  }
  function setMicTrackEnabled(on) {
    if (micStream) { try { micStream.getAudioTracks().forEach(function (tr) { tr.enabled = !!on; }); } catch (e) {} }
  }
  var micPrimePromise = null; /* b211: salom mikrofon ochilishini kutadi */
  function primeMicPermission() {
    if (!isPhoneAnime()) return null;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return null;
    /* b211: oqim KUB BOSILGAN HARAKAT ichida ochiladi va YOPILMAYDI.
       Ilgari ruxsat berilgan bo'lsa oqim salom videosidan keyin,
       harakatsiz ochilardi — shu qurilmada Android uni har safar
       NotReadableError bilan rad etdi (boshqa ilovalar yopiq bo'lsa ham).
       Salom/TTS paytida track o'chirilgan (enabled=false) turadi:
       ovoz yozilmaydi, lekin oqim ochiq qoladi va tinglashda
       qayta getUserMedia kerak bo'lmaydi. */
    micPrimePromise = getMicStream().then(function () {
      micDenied = false; micRetryCount = 0; hideNotice();
      setMicTrackEnabled(false);
      scheduleAutoListen(700);
    }).catch(function (err) {
      lastVoiceError = String(err && err.name || err || 'mic');
      if (lastVoiceError === 'NotAllowedError') { armMicTap(); return; }
      micRetryCount = 0; scheduleAutoListen(1800); /* salomdan keyin qayta urinadi */
    });
    return micPrimePromise;
  }
  /* Xato qotib qolmaydi: ekranni bir marta bosish (harakat ichida)
     mikrofonni qayta ochadi. Qizil tugma/kub bosilishi bunga kirmaydi. */
  function armMicTap() {
    if (micTapArmed) return;
    micTapArmed = true;
    document.addEventListener('pointerdown', function handler(e) {
      if (e.target && e.target.closest && e.target.closest('#aiLunaHangupBtn,.luna-anime-entry,.ai-luna-hero .luna-logo-img')) return;
      micTapArmed = false;
      document.removeEventListener('pointerdown', handler, true);
      if (!enabled || !callActive || speaking || greetingActive || busyThinking) return;
      micDenied = false; micRetryCount = 0; hideNotice();
      startMic(true);
    }, true);
  }
  function stopRecorder(discard) {
    recDiscard = !!discard;
    cancelAnimationFrame(recRaf); recRaf = 0;
    var r = recorder; recorder = null;
    if (r && r.state !== 'inactive') { try { r.stop(); } catch (e) {} }
    /* recStream (clone) bu yerda yopilmaydi: avval recorder onstop bo'lib
       ma'lumot flush bo'ladi, keyin clone yopiladi (b206 tartib) */
    if (!callActive) releaseMicStream();
  }
  function stopMic(silent) {
    micSeq++;
    if (recorder || recStream) stopRecorder(true);
    clearTimeout(micTimer);
    var rec = recognition; recognition = null;
    if (rec) micStoppingUntil = Date.now() + 500;
    var was = listening; listening = false;
    if (rec) { try { rec.onresult = rec.onend = rec.onerror = rec.onstart = null; } catch (e) {}
      try { rec.abort(); } catch (e) {}
      try { rec.stop(); } catch (e) {} }
    if (!enabled || !callActive) releaseMicStream(); else setMicTrackEnabled(false); /* b211: oqim saqlanadi, track o'chadi */
    if (was || !silent) refreshLabels();
    if (statusEl && !listening) statusEl.textContent = t(state);
  }
  window.__lunaStopMic = stopMic;
  function startMic(auto) {
    var input = document.getElementById('aiInput');
    var sendBtn = document.getElementById('aiSend');
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!input || listening || recognition || recorder) return;
    if (Date.now() < micStoppingUntil) { if (auto) scheduleAutoListen(550); return; }
    /* Luna band paytda mic ochilmaydi: aks holda yozuv tugashi Stop
       tugmasini bosib generatsiyani/tasdiqni bekor qilib yuborardi */
    if (auto && (speaking || greetingActive)) return;
    if (busyThinking || (sendBtn && sendBtn.classList.contains('stop'))) {
      if (!auto) showNotice(confirmPending() ? t('confirmWait') : t('busy'));
      else scheduleAutoListen(800);
      return;
    }
    /* b203: o'rnatilgan PWA/TWA ichida SpeechRecognition yo'q yoki
       ruxsat berilgan bo'lsa ham 'service-not-allowed' beradi —
       u yerda darhol yozib server STT ishlatiladi. */
    if (!SR || useRecorder || (auto && isPhoneAnime() && !window.__lunaSrFallback)) { startRecorder(auto); return; } /* b205: telefonda SR loopi yo'q */
    hideNotice();
    stopSpeech();
    releaseMicStream(); /* b211: ochiq oqim nutq xizmatiga mikrofonni bermaydi */
    var mySeq = ++micSeq;
    var rec = new SR(); recognition = rec;
    var langs = micLangs();
    rec.lang = langs[Math.min(micLangIdx, langs.length - 1)];
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    var finalText = '', sent = false, pendingErr = '', finished = false;
    rec.onstart = function () {
      if (mySeq === micSeq) { listening = true; micDenied = false; micRetryCount = 0; window.__lunaSrFallback=false; hideNotice(); setCallStatus(t('speakNow'), true); refreshLabels(); }
    };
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
    /* b202: onerror dan keyin ham onend keladi — ikkalasi bitta finish
       orqali o'tadi. Ilgari onerror recognition'ni darhol bo'shatib,
       eski yozuv yopilmasdan yangisi ochilar va Chrome yana
       'not-allowed' berardi; xato esa micDenied bilan qotib qolardi. */
    function finishRec() {
      if (finished || mySeq !== micSeq) return;
      finished = true;
      recognition = null; listening = false; clearTimeout(micTimer);
      micStoppingUntil = Date.now() + 350;
      refreshLabels();
      if (statusEl) statusEl.textContent = t(state);
      if (enabled && finalText.trim() && sendBtn && !sent && !sendBtn.classList.contains('stop')) {
        sent = true;
        sendBtn.click();
        return;
      }
      if (enabled && finalText.trim() && sendBtn && sendBtn.classList.contains('stop')) {
        showNotice(confirmPending() ? t('confirmWait') : t('busy'));
        return;
      }
      if (!enabled) return;
      var err = pendingErr;
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        /* Ruxsat aslida berilgan bo'lishi mumkin (harakatsiz ochilish /
           eski yozuv bilan to'qnashuv) — avval o'zi qayta urinadi,
           bo'lmasa ekranni bosish ochadi. Qotib qolmaydi. */
        if (auto && callActive && micRetryCount < 1) {
          micRetryCount++;
          scheduleAutoListen(1200);
        } else if (window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          /* Ruxsat bor, lekin nutq xizmati ishlamayapti (PWA) — yozib serverga yuboramiz */
          useRecorder = true; micDenied = false; micRetryCount = 0;
          scheduleAutoListen(500);
        } else {
          micDenied = true;
          showNotice(t('micTap'), 12000);
          armMicTap();
        }
        return;
      }
      if (err === 'audio-capture') {
        if (auto && callActive && micRetryCount < 3) {
          micRetryCount++;
          showNotice(t('micBusy'), 4000);
          scheduleAutoListen(1600);
        } else { showNotice(t('micTap'), 12000); armMicTap(); }
        return;
      }
      if (err === 'language-not-supported') {
        if (micLangIdx < micLangs().length - 1) { micLangIdx++; scheduleAutoListen(450); }
        else if (auto) scheduleAutoListen(2000);
        return;
      }
      if (err === 'no-speech') { if (auto) scheduleAutoListen(450); else showNotice(t('micNoSpeech')); return; }
      if (err === 'network') {
        if (auto && callActive && window.MediaRecorder) { useRecorder = true; scheduleAutoListen(600); }
        else if (auto && callActive) scheduleAutoListen(2200);
        return;
      }
      if (err && err !== 'aborted') { if (auto && callActive) scheduleAutoListen(1600); return; }
      if (!finalText.trim()) {
        input.value = '';
        scheduleAutoListen(550); /* jimlik — suhbat davom etadi */
      }
    }
    rec.onend = finishRec;
    rec.onerror = function (ev) {
      if (mySeq !== micSeq) return;
      pendingErr = (ev && ev.error) || '';
      /* onend kelmasa ham qotib qolmasin */
      setTimeout(finishRec, 1200);
    };
    try {
      rec.start(); listening = true; refreshLabels();
      clearTimeout(micTimer);
      micTimer = setTimeout(function () {
        if (mySeq === micSeq && listening) { stopMic(true); scheduleAutoListen(300); }
      }, 30000);
    } catch (e) {
      recognition = null; listening = false; refreshLabels();
      micStoppingUntil = Date.now() + 500;
      if (auto && callActive && micRetryCount < 2) { micRetryCount++; scheduleAutoListen(1400); }
      else if (callActive) { showNotice(t('micTap'), 12000); armMicTap(); }
    }
  }

  /* b203: Zaxira tinglash — MediaRecorder bilan yozadi, jimlikni sezib
     to'xtaydi va ovozni server STT'ga (/api/stt) yuborib matnni chatga beradi.
     PWA ichida SpeechRecognition ishlamaganida ham real-time suhbat davom etadi. */
  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result || '').split(',')[1] || ''); };
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
  }
  function fetchStt(b64, mime) {
    var token = '';
    try { token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken') || ''; } catch (e) {}
    if (!token) return Promise.reject(new Error('no_token'));
    function once(base) {
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 60000) : 0;
      return fetch(base + '/api/stt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
        body: JSON.stringify({ audio: b64, mime: mime, lang: lang() }),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        clearTimeout(timer);
        return res.json().catch(function () { return null; }).then(function (j) {
          if (!res.ok || !j || !j.success) throw new Error(((j && (j.code||j.error||j.message)) || ('stt_' + res.status)) + ' ['+res.status+']');
          return String(j.text || '').trim();
        });
      });
    }
    return once(ttsApiBase()).catch(function () { return once('https://cludecustomerbackend.onrender.com'); });
  }
  function startRecorder(auto) {
    var input = document.getElementById('aiInput');
    var sendBtn = document.getElementById('aiSend');
    if (!input || listening || recorder) return;
    if (!window.MediaRecorder || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      micDenied = true; showNotice(t('micNo'), 8000); return;
    }
    if (auto && (speaking || greetingActive)) return;
    if (busyThinking || (sendBtn && sendBtn.classList.contains('stop'))) {
      if (!auto) showNotice(confirmPending() ? t('confirmWait') : t('busy'));
      else scheduleAutoListen(800);
      return;
    }
    hideNotice();
    stopSpeech();
    var mySeq = ++micSeq;
    getMicStream().then(function (stream) {
      if (mySeq !== micSeq || !enabled) return;
      micDenied = false; micRetryCount = 0;
      setMicTrackEnabled(true); /* b211: saqlangan oqim endi tinglaydi */
      /* b206: recorder clone oqimda yozadi, analizator asosiy oqimda;
         clone onstop dan keyin yopiladi, asosiy oqim keyingi gapga qoladi */
      var recClone = null;
      try { recClone = stream.clone(); } catch (e) { recClone = stream; }
      recStream = recClone; recDiscard = false;
      var mime = '';
      var candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];
      for (var i = 0; i < candidates.length; i++) {
        try { if (MediaRecorder.isTypeSupported(candidates[i])) { mime = candidates[i]; break; } } catch (e) {}
      }
      var rec;
      try { rec = mime ? new MediaRecorder(recClone, { mimeType: mime }) : new MediaRecorder(recClone); }
      catch (e) { rec = new MediaRecorder(recClone); }
      recorder = rec;
      var chunks = [], startedAt = Date.now(), speechAt = 0, lastLoudAt = 0, stopped = false, peakRms = 0, noiseFloor = 0.003, loudFrames = 0, lastLevelAt = 0;
      rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
      rec.onstop = function () {
        var wasDiscard = recDiscard;
        stopRecorderCleanupOnly();
        listening = false; refreshLabels();
        if (statusEl) statusEl.textContent = t(state);
        if (wasDiscard || mySeq !== micSeq || !enabled) return;
        var blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' });
        if (blob.size < 1200) { lastVoiceError='small_'+blob.size; setCallStatus(t('noVoice')+' ('+lastVoiceError+')', true); scheduleAutoListen(700); return; }
        /* VAD jim deb hisoblasa ham birinchi yozuvlar serverga boradi:
           analizator xato qilsa ham gap STT'da topiladi va diag'da ko'rinadi.
           Ketma-ket jimlikda kvota yemasin deb 2 tadan keyin tashlanadi. */
        if (!speechAt && peakRms < 0.004) {
          silentSttCount++;
          if (silentSttCount > 2) { lastVoiceError='vad_peak_'+peakRms.toFixed(3); setCallStatus(t('noVoice')+' ('+lastVoiceError+')', true); scheduleAutoListen(900); return; }
        } else silentSttCount = 0;
        setCallStatus(t('sttWait'), true); showNotice(t('sttWait'), 30000);
        blobToBase64(blob).then(function (b64) {
          return fetchStt(b64, blob.type);
        }).then(function (text) {
          hideNotice();
          if (!enabled) return;
          if (text) { silentSttCount = 0; setCallStatus(t('thinking'));
            input.value = text;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            if (sendBtn && !sendBtn.classList.contains('stop')) { sendBtn.click(); return; }
            showNotice(confirmPending() ? t('confirmWait') : t('busy'));
          }
          setCallStatus(t('micNoSpeech')); scheduleAutoListen(600);
        }).catch(function (err) {
          hideNotice(); lastVoiceError=String(err&&err.message||err||'stt');
          if (enabled && callActive) { showNotice(t('sttError')+': '+lastVoiceError, 9000); scheduleAutoListen(2500); }
        });
      };
      function stopRecorderCleanupOnly() {
        cancelAnimationFrame(recRaf); recRaf = 0;
        if (recorder === rec) recorder = null;
        if (recStream === recClone) recStream = null;
        if (recClone !== stream) stopStreamTracks(recClone); /* clone faqat onstop dan keyin */
        setMicTrackEnabled(false); /* b211: keyingi gapgacha track o'chiq, oqim ochiq */
        if (!callActive) releaseMicStream();
        /* AudioContext yopilmaydi (b206): har yozuvda ochib-yopish Androidda
           oqimni o'ldirib NotReadableError berardi; tugunlar uziladi xolos */
        if (recSrc) { try { recSrc.disconnect(); } catch (e) {} recSrc = null; }
      }
      function finishRecord() {
        if (stopped) return; stopped = true;
        if (rec.state !== 'inactive') { try { rec.stop(); } catch (e) {} }
      }
      /* Ovoz balandligini kuzatamiz: gap boshlangach 1.2s jimlik = gap tugadi;
         umuman gap bo'lmasa 9s dan keyin qayta tinglaydi; eng ko'pi 25s. */
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          if (!recCtx || recCtx.state === 'closed') recCtx = new AC();
          if (recCtx.resume) recCtx.resume().catch(function(){});
          var src = recCtx.createMediaStreamSource(stream); recSrc = src;
          var analyser = recCtx.createAnalyser();
          analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.25;
          src.connect(analyser);
          var data = new Uint8Array(analyser.frequencyBinCount);
          var tick = function () {
            if (mySeq !== micSeq || stopped) return;
            analyser.getByteTimeDomainData(data);
            var sum = 0;
            for (var i = 0; i < data.length; i++) { var d = (data[i] - 128) / 128; sum += d * d; }
            var rms = Math.sqrt(sum / data.length);
            var now = Date.now();
            if (rms > peakRms) peakRms = rms;
            /* Shovqin faqat boshida va juda past bo'lsa o'rganiladi;
               ilgari ovozning o'zi 'shovqin' bo'lib chegara ko'tarilib ketardi */
            if (!speechAt && now - startedAt < 700 && rms < 0.012) noiseFloor = Math.min(0.005, noiseFloor * 0.92 + rms * 0.08);
            var threshold = Math.max(0.0075, Math.min(0.014, noiseFloor * 2.2));
            if (now - lastLevelAt > 600) { lastLevelAt = now; setCallStatus((speechAt ? t('heard') : t('speakNow')) + ' • ' + rms.toFixed(3), true); }
            if (rms > threshold) { loudFrames++; if (loudFrames >= 2) { if (!speechAt) { speechAt = now; setCallStatus(t('heard'), true); } lastLoudAt = now; } }
            else loudFrames = 0;
            if (speechAt && now - lastLoudAt > 1100 && now - speechAt > 450) { finishRecord(); return; }
            if (!speechAt && now - startedAt > 8000) { lastVoiceError='vad_peak_'+peakRms.toFixed(3); finishRecord(); return; }
            if (now - startedAt > 25000) { finishRecord(); return; }
            recRaf = requestAnimationFrame(tick);
          };
          recRaf = requestAnimationFrame(tick);
        } else {
          setTimeout(finishRecord, 8000);
          speechAt = Date.now();
        }
      } catch (e) { setTimeout(finishRecord, 8000); speechAt = Date.now(); }
      rec.start(250);
      listening = true; setCallStatus(t('speakNow'), true); refreshLabels();
    }).catch(function (err) {
      if (mySeq !== micSeq) return;
      lastVoiceError=String(err&&err.name||err||'mic'); listening = false; refreshLabels(); setCallStatus(t('sttError')+': '+lastVoiceError, true);
      if (lastVoiceError === 'mic_released') { scheduleAutoListen(600); return; }
      if (auto && callActive && micRetryCount < 2) {
        micRetryCount++; releaseMicStream();
        scheduleAutoListen(1500 + micRetryCount * 1200);
      } else if (auto && callActive && (window.SpeechRecognition || window.webkitSpeechRecognition) && !window.__lunaSrFallback) {
        showMicDiag(lastVoiceError); /* b211 */
        /* b211: getUserMedia yo'li band bo'lsa nutq xizmati boshqa yo'l bilan ochadi */
        window.__lunaSrFallback = true; useRecorder = false; micRetryCount = 0; releaseMicStream();
        setCallStatus(t('micBusy'), true);
        setTimeout(function(){ if(enabled && callActive && !listening) startMic(true); }, 1800);
      }
      else if (auto && callActive) { armFileCapture(); }
      else { showNotice(t('micTap'), 12000); armMicTap(); }
    });
  }
  /* b211: xato qolsa holatda aniq sabab ko'rinadi: ruxsat holati,
     audio qurilmalar soni va ilova/brauzer — skrinshotdan bilinadi */
  function showMicDiag(errName) {
    var parts = [isStandalonePwa() ? 'ilova' : 'brauzer'];
    var jobs = [];
    try {
      if (navigator.permissions && navigator.permissions.query) jobs.push(navigator.permissions.query({ name: 'microphone' }).then(function (perm) { parts.push('ruxsat: ' + perm.state); }).catch(function () {}));
    } catch (e) {}
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) jobs.push(navigator.mediaDevices.enumerateDevices().then(function (devs) {
        parts.push('qurilma: ' + (devs || []).filter(function (d) { return d.kind === 'audioinput'; }).length);
      }).catch(function () {}));
    } catch (e) {}
    Promise.all(jobs).then(function () { setCallStatus(t('sttError') + ': ' + errName + ' (' + parts.join(', ') + ')', true); });
  }
  /* b211: oxirgi zaxira — native audio yozish. getUserMedia ham,
     SpeechRecognition ham ishlamasa, ekranni bosish telefonning
     o'z ovoz yozuvchisini ochadi (capture), fayl server STT'ga boradi.
     Real-time emas, lekin gap yetib boradi. */
  var fileCaptureArmed = false;
  function armFileCapture() {
    setCallStatus(t('micTap'), true); showNotice(t('micTap'), 15000);
    if (fileCaptureArmed) return;
    fileCaptureArmed = true;
    document.addEventListener('pointerdown', function handler(e) {
      if (e.target && e.target.closest && e.target.closest('#aiLunaHangupBtn,.luna-anime-entry,.ai-luna-hero .luna-logo-img')) return;
      fileCaptureArmed = false;
      document.removeEventListener('pointerdown', handler, true);
      if (!enabled || !callActive || speaking || greetingActive || busyThinking) return;
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'audio/*'; inp.setAttribute('capture', '');
      inp.style.display = 'none';
      document.body.appendChild(inp);
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0];
        inp.remove();
        if (!f || !enabled) { if (enabled && callActive) armFileCapture(); return; }
        setCallStatus(t('sttWait'), true); showNotice(t('sttWait'), 30000);
        blobToBase64(f).then(function (b64) { return fetchStt(b64, f.type || 'audio/mp4'); }).then(function (text) {
          hideNotice();
          var input = document.getElementById('aiInput'), sendBtn = document.getElementById('aiSend');
          if (text && input && sendBtn && !sendBtn.classList.contains('stop')) {
            input.value = text; input.dispatchEvent(new Event('input', { bubbles: true })); sendBtn.click(); return;
          }
          if (enabled && callActive) armFileCapture();
        }).catch(function (err) {
          hideNotice(); lastVoiceError = String(err && err.message || err || 'stt');
          showNotice(t('sttError') + ': ' + lastVoiceError, 9000);
          if (enabled && callActive) armFileCapture();
        });
      });
      inp.click();
    }, true);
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
      if (listening || recognition || recorder) { stopMic(); return; }
      micDenied = false;
      startMic();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopMic(true);
      else scheduleAutoListen(600);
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
  function setupHangup() {
    if (document.getElementById('aiLunaHangupBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'aiLunaHangupBtn';
    btn.className = 'ai-luna-hangup';
    btn.innerHTML = '<svg width="27" height="27" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
    btn.addEventListener('click', function () {
      /* Qo'ng'iroq tugadi: tinglash/ovoz to'xtaydi, anime rejimi yopiladi */
      callActive = false;
      clearTimeout(autoTimer);
      stopMic(true);
      stopSpeech();
      enabled = false;
      applyEnabled();
    });
    panel.appendChild(btn);
    if (!document.getElementById('aiLunaCallStatus')) { var cs=document.createElement('div'); cs.id='aiLunaCallStatus'; cs.className='ai-luna-call-status'; cs.setAttribute('role','status'); panel.appendChild(cs); }
    try {
      var mq = window.matchMedia('(max-width:1024px),(hover:none) and (pointer:coarse) and (max-width:1366px)');
      var onMq = function () {
        if (!enabled) return;
        callActive = isPhoneAnime();
        if (callActive) scheduleAutoListen(600);
        else { clearTimeout(autoTimer); stopMic(true); }
      };
      if (mq.addEventListener) mq.addEventListener('change', onMq);
      else if (mq.addListener) mq.addListener(onMq);
    } catch (e) {}
  }
  setupMic(); setupVoiceBtn(); setupHangup();

  function showFallback(msg, retry) {
    stage.innerHTML = '<div class="ai-avatar3d-fallback"><div><img src="assets/luna-sparkle.png?v=20261219b213" alt="Luna"><div>' + msg + '</div>' +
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
      micDenied = false; micRetryCount = 0; micLangIdx = 0;
      callActive = isPhoneAnime(); setCallStatus(callActive?t('waiting'):'', true);
      start(); scrollMessages();
      /* Salom: video asl ovozi bilan, keyin o'zi tinglaydi (real-time).
         b211: telefonda salom mikrofon ochilishini kutadi (eng ko'pi 3s) —
         aks holda salom ovozi mikrofon ochilishini NotReadableError qilardi */
      if (callActive && micPrimePromise) {
        Promise.race([micPrimePromise, new Promise(function (res) { setTimeout(res, 3000); })])
          .then(function () { if (enabled && !speaking) playGreeting(); });
      } else {
        setTimeout(function () { if (enabled && !speaking) playGreeting(); }, 350);
      }
      scheduleAutoListen(1800);
    }
    else { callActive = false; setCallStatus(''); clearTimeout(autoTimer); hideNotice(); if (api) api.pause(); stopSpeech(); stopMic(true); }
    if (api) requestAnimationFrame(function () { api.resize(); });
  }
  function toggleAnime() {
    enabled = !enabled;
    if (enabled) {
      var primeP = primeMicPermission(); /* b211: avval mikrofon oqimi harakat ichida ochiladi */
      /* b211: jim ovoz prime mikrofon ochilishi bilan bir vaqtda emas, keyin */
      if (primeP && primeP.then) primeP.then(function(){ window.__lunaPrimeVoice(); }, function(){ window.__lunaPrimeVoice(); });
      else window.__lunaPrimeVoice();
    } else window.__lunaPrimeVoice();
    applyEnabled();
  }
  entries.forEach(function (entry) { entry.addEventListener('click', toggleAnime); });
  /* Katta Luna logosi ham kirish: uni bosish anime rejimini ochadi */
  document.addEventListener('click', function (e) {
    if (!enabled && e.target && e.target.closest && e.target.closest('.ai-luna-hero .luna-logo-img')) toggleAnime();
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
     1-video: yangi yil fonidagi salom videosi (luna-reze-voice.mp4, 8s, o'z ovozi bilan);
     2-video: javob berayotganda ovozsiz talking video (luna-reze-talking.mp4 —
     og'zi qimirlaydi, qo'llari harakatlanadi, loop; ovoz TTS'dan keladi);
     3-video: qimirlamaydigan still idle (luna-reze-idle-still.mp4).
     Salom tugashi bilan stillga, javob (streaming/TTS) boshlanishi bilan
     talking'ga, javob tugashi bilan yana stillga o'tiladi.
     Talking video yuklanmasa still turadi; salom videosi yuklanmasa qayta urinish kartasi chiqadi. */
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
        /* b203: birinchi kadr chiqishi bilan sahna ko'rsatiladi —
           'canplay' PWA'da kech kelib yuklanish qotib qolardi */
        ['loadeddata', 'canplay'].forEach(function (evName) {
          v.addEventListener(evName, function () {
            if (settled) return;
            settled = true; clearTimeout(timer); resolve(v);
          });
        });
        v.addEventListener('error', function () {
          if (!settled) { settled = true; clearTimeout(timer); reject(new Error('video error')); }
        }, true);
        v.load();
      });
    }
    /* b211: ekran shakliga mos manba — portret telefon/planshetda 9:16,
       kompyuter va landshaftda mavjud 16:9 keng video */
    var phoneVideo = window.innerWidth <= 1024 && window.innerHeight > window.innerWidth;
    document.body.classList.toggle('luna-phone-video', phoneVideo);
    var srcPrefix = phoneVideo ? 'assets/luna-reze-phone-' : 'assets/luna-reze-';
    var greetVideo = makeVideo(srcPrefix + 'voice.mp4?v=20261219b213', 'ai-avatar3d-video-greet');
    var talkVideo = makeVideo(srcPrefix + 'talking.mp4?v=20261219b213', 'ai-avatar3d-video-talk');
    var idleVideo = makeVideo(srcPrefix + 'idle-still.mp4?v=20261219b213', 'ai-avatar3d-video-idle');
    talkVideo.loop = true;
    idleVideo.loop = true;
    idleVideo.autoplay = true;
    /* b199: har videoning xira nusxasi fon bo'lib ekran chetlarini
       to'ldiradi; asosiy video markazda contain — to'liq bo'y kesilmaydi.
       Fon nusxa ovozsiz, asosiy video bilan birga o'ynaydi/to'xtaydi va
       ko'rinishi ham unga ergashadi. */
    function makeBg(fg) {
      var bg = makeVideo(fg.src, 'ai-avatar3d-video-bg');
      bg.preload = 'none'; /* fon nusxa asosiy video bilan tarmoqqa talashmasin */
      bg.loop = true; bg.muted = true; bg.defaultMuted = true;
      bg.setAttribute('muted', '');
      function syncVis() { bg.style.visibility = fg.style.visibility || 'visible'; }
      if (window.MutationObserver) new MutationObserver(syncVis).observe(fg, { attributes: true, attributeFilter: ['style'] });
      fg.addEventListener('play', function () {
        syncVis();
        if (bg.readyState === 0) { try { bg.load(); } catch (e) {} }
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
    /* b203: videolar darhol sahnaga qo'yiladi — still kadr yuklanishi
       bilan Luna ko'rinadi, 'yuklanyapti' yozuvi qotib qolmaydi */
    stage.innerHTML = '';
    talkVideo.style.visibility = 'hidden';
    greetVideo.style.visibility = 'hidden';
    var posterSrc = srcPrefix + 'poster.jpg?v=20261219b213';
    idleVideo.poster = posterSrc;
    greetVideo.poster = posterSrc;
    stage.appendChild(idleBg); stage.appendChild(idleVideo);
    stage.appendChild(talkBg); stage.appendChild(talkVideo);
    stage.appendChild(greetBg); stage.appendChild(greetVideo);
    return Promise.all([
      waitCanPlay(greetVideo, 6000),
      /* Still video kelmasa ham salom videosi oxirgi kadrda to'xtab still bo'lib turadi */
      waitCanPlay(idleVideo, 6000).catch(function () { return null; }),
      /* Talking video kelmasa javobda still turadi, ovoz/subtitr ishlayveradi */
      waitCanPlay(talkVideo, 6000).catch(function () { return null; })
    ]).then(function (ready) {
      var idleReady = !!ready[1];
      var talkReady = !!ready[2];
      if (!idleReady) { idleBg.remove(); idleVideo.remove(); }
      if (!talkReady) { talkBg.remove(); talkVideo.remove(); }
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
          /* b209 yangi yil klipi: ovoz ~0.9s da boshlanib ~6.0s da tugaydi (silencedetect) */
          return phoneVideo ? Math.max(0, Math.min(1, (greetVideo.currentTime - 0.43) / 6.06)) : Math.max(0, Math.min(1, (greetVideo.currentTime - 0.9) / 5.12));
        }
      };
    });
  }

  async function start() {
    if (started) { if (api) api.resume(); return; }
    started = true;
    showFallback(t('loading'), false);
    try {
      try { api = await buildVideo(); }
      catch (firstErr) { api = await buildVideo(); } /* bir marta qayta urinish */
    } catch (videoErr) {
      /* Eski 3D GLB/procedural zaxira yo'q: video kelmasa faqat
         qayta urinish kartasi chiqadi, eski model hech qachon ochilmaydi. */
      failed = true; started = false; api = null;
      if (enabled) { showFallback(t('failed'), true); scheduleAutoListen(600); }
      return;
    }
    if (!enabled) { started = false; if (api) api.pause(); return; }
    failed = false;
    api.setState(state, talkUntil);
    api.resume();
    if (greetingPending && enabled && !speaking) playGreeting();
  }
})();
