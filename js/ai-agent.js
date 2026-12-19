// Luna — reja + jonli qadamlar lentasi (faqat vazifada) + tasdiqlash + chat tarixi (Supabase)
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uiLang82 = () => (window.I18N && I18N.currentLanguage) || localStorage.getItem('admin-language') || 'uz';
  const t82 = (txt) => { try { return window.I18NEngine ? I18NEngine.translate(String(txt), uiLang82()) : txt; } catch(e){ return txt; } };
  // Luna sozlamalari: dinamik matnlar lug'atga tushmaydi (birlashtirilgan), shuning uchun lokal tarjima
  const LSET = {
    keyPrefix: { uz: "Kalit serverda shifrlangan saqlanadi, hech kimga ko'rinmaydi. ", ru: "Ключ хранится на сервере в зашифрованном виде, его никто не видит. ", en: "The key is stored encrypted on the server, nobody can see it. " },
    groq: { uz: "Bepul Groq kalit: console.groq.com \u2192 API Keys \u2192 Create API Key. Juda tez ishlaydi. Rasm generatsiya bepul Pollinations orqali ishlaydi, kalit kerak emas.", ru: "Бесплатный ключ Groq: console.groq.com \u2192 API Keys \u2192 Create API Key. Работает очень быстро. Генерация изображений \u2014 бесплатно через Pollinations, ключ не нужен.", en: "Free Groq key: console.groq.com \u2192 API Keys \u2192 Create API Key. Very fast. Image generation works free via Pollinations, no key needed." },
    gemini: { uz: "Bepul Gemini kalit: aistudio.google.com \u2192 Get API key \u2192 Create API key (yangi loyiha). 403 chiqsa loyiha tasdig'i kerak bo'ladi \u2014 xato matnida aytiladi. Rasm generatsiya ham ishlaydi.", ru: "Бесплатный ключ Gemini: aistudio.google.com \u2192 Get API key \u2192 Create API key (новый проект). Если выйдет 403, нужно подтверждение проекта \u2014 об этом сказано в тексте ошибки. Генерация изображений тоже работает.", en: "Free Gemini key: aistudio.google.com \u2192 Get API key \u2192 Create API key (new project). If you get 403, the project needs verification \u2014 the error text explains it. Image generation also works." },
    openai: { uz: "OpenAI kalit: platform.openai.com \u2192 API keys. Rasm generatsiya ham ishlaydi.", ru: "Ключ OpenAI: platform.openai.com \u2192 API keys. Генерация изображений тоже работает.", en: "OpenAI key: platform.openai.com \u2192 API keys. Image generation also works." },
    anthropic: { uz: "Claude kalit: console.anthropic.com \u2192 API Keys. Rasm generatsiya bepul Pollinations orqali ishlaydi.", ru: "Ключ Claude: console.anthropic.com \u2192 API Keys. Генерация изображений \u2014 бесплатно через Pollinations.", en: "Claude key: console.anthropic.com \u2192 API Keys. Image generation works free via Pollinations." },
    minimax: { uz: "MiniMax kalit: platform.minimax.io \u2192 API Keys. Arzon pullik modellar (M3.1 Flash / M3). Rasm generatsiya bepul Pollinations orqali ishlaydi.", ru: "Ключ MiniMax: platform.minimax.io \u2192 API Keys. Недорогие платные модели (M3.1 Flash / M3). Генерация изображений \u2014 бесплатно через Pollinations.", en: "MiniMax key: platform.minimax.io \u2192 API Keys. Cheap paid models (M3.1 Flash / M3). Image generation works free via Pollinations." },
    modelHintLive: { uz: n => "Ro\u2018yxat kalitingiz bilan provayderdan olindi (" + n + " ta model).", ru: n => "Список получен от провайдера по вашему ключу (" + n + " моделей).", en: n => "List fetched from the provider with your key (" + n + " models)." },
    modelHint: { uz: 'Kalitni kiritib "Modellarni yangilash" bossangiz, mavjud modellar provayderdan olinadi.', ru: 'Введите ключ и нажмите \u00abОбновить модели\u00bb \u2014 доступные модели будут получены от провайдера.', en: 'Enter the key and press "Refresh models" and the available models will be fetched from the provider.' },
    notConnected: { uz: 'Ulanmagan', ru: 'Не подключено', en: 'Not connected' },
    serverFail: { uz: "Serverga ulanib bo'lmadi", ru: 'Не удалось подключиться к серверу', en: 'Could not connect to the server' },
    checking: { uz: 'Tekshiryapman...', ru: 'Проверяю...', en: 'Checking...' },
    fetching: { uz: 'Olyapman...', ru: 'Получаю...', en: 'Fetching...' },
    refreshModels: { uz: 'Modellarni yangilash', ru: 'Обновить модели', en: 'Refresh models' },
    saveTest: { uz: 'Saqlash va tekshirish', ru: 'Сохранить и проверить', en: 'Save and test' },
    modelsFound: { uz: n => n + " ta model topildi, ro\u2018yxatdan tanlang.", ru: n => "Найдено моделей: " + n + ", выберите из списка.", en: n => n + " models found, pick one from the list." },
    custom: { uz: "Boshqa (qo\u2018lda yozish)", ru: 'Другое (ввести вручную)', en: 'Other (enter manually)' },
    error: { uz: 'Xato', ru: 'Ошибка', en: 'Error' }
  };
  const L = (k, arg) => { const v = LSET[k]; if (!v) return k; const t = v[uiLang82()] || v.uz; return typeof t === 'function' ? t(arg) : t; };
  // Backend/LB xato va muvaffaqiyat matnlari (o'zbekcha keladi) -> UI tili
  function localizeAiMsg(msg) {
    const m = String(msg || ''); const lang = uiLang82(); if (lang === 'uz' || !m) return m;
    const R = (ru, en) => lang === 'ru' ? ru : en;
    let x;
    if (/^Barcha serverlar/.test(m)) return R('Все серверы временно заняты или просыпаются. Подождите немного и попробуйте ещё раз.', 'All servers are temporarily busy or waking up. Please wait a bit and try again.');
    if (/^AI ulandi \(tanlangan model band edi, (.+) bilan tekshirildi\)/.test(m)) { x = m.match(/, (.+) bilan/)[1]; return R('AI подключён (выбранная модель была занята, проверено через ' + x + ')', 'AI connected (the selected model was busy, tested with ' + x + ')'); }
    if (m === 'AI ulandi') return R('AI подключён', 'AI connected');
    if (/^Kalit saqlandi, lekin model hozir band/.test(m)) return R('Ключ сохранён, но модель сейчас занята (503) \u2014 высокий спрос. Напишите Luna через некоторое время и попробуйте ещё раз.', 'Key saved, but the model is busy right now (503) \u2014 high demand. Message Luna in a bit and try again.');
    if (/^Model hozir band/.test(m)) return R("Модель сейчас занята (503) \u2014 высокий спрос. С ключом всё в порядке, попробуйте позже или выберите другую модель.", "The model is busy right now (503) \u2014 high demand. Your key is fine, try again later or pick another model.");
    if (/^API kalit kiriting/.test(m)) return R('Введите API-ключ! Для этого провайдера сохранённого ключа нет.', 'Enter an API key! There is no saved key for this provider.');
    if (/^Avval API kalitni kiriting/.test(m)) return R('Сначала введите API-ключ, затем обновите модели.', 'Enter the API key first, then refresh the models.');
    if ((x = m.match(/^Bu kalit (.+) kalitiga o'xshaydi, (.+) kaliti emas\./))) return R('Этот ключ похож на ключ ' + x[1] + ', а не ' + x[2] + '. Выберите правильного провайдера или введите ключ ' + x[2] + '.', 'This key looks like a ' + x[1] + ' key, not ' + x[2] + '. Pick the right provider or enter a ' + x[2] + ' key.');
    if (/^Server javobi tushunarsiz \((\d+)\)/.test(m)) { x = m.match(/\((\d+)\)/)[1]; return R('Непонятный ответ сервера (' + x + '). Попробуйте позже.', 'Unclear server response (' + x + '). Try again later.'); }
    if (/^Server xatosi \((\d+)\)/.test(m)) { x = m.match(/\((\d+)\)/)[1]; return R('Ошибка сервера (' + x + '). Попробуйте ещё раз.', 'Server error (' + x + '). Please try again.'); }
    if (/^Tekshirish juda uzoq/.test(m)) return R('Проверка заняла слишком много времени. Проверьте интернет и попробуйте ещё раз.', 'The check took too long. Check your connection and try again.');
    if (/^Serverga ulanib bo'lmadi/.test(m)) return R('Не удалось подключиться к серверу. Проверьте интернет и попробуйте ещё раз.', 'Could not connect to the server. Check your connection and try again.');
    if (/^Modellar ro'yxati/.test(m)) return R('Список моделей не пришёл вовремя. Попробуйте ещё раз.', 'The model list did not arrive in time. Please try again.');
    if (/^AI javobi \d+ soniyada/.test(m)) return R('Ответ AI не пришёл вовремя. Попробуйте ещё раз.', 'The AI response did not arrive in time. Please try again.');
    if (/^AI xizmatiga ulanib bo'lmadi/.test(m)) return R('Не удалось подключиться к AI-сервису.', 'Could not connect to the AI service.');
    if (/^Provayder tanlang/.test(m)) return R('Выберите провайдера', 'Select a provider');
    if (m === 'Xato') return L('error');
    return t82(m);
  }
  const token = () => localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
  const apiBase = () => (window.__API_BASE_URL__ || 'https://cloud-api-lb.xojiakbarxasanboyev28.workers.dev').replace(/\/$/, '');
  // Sozlama tekshiruvi osilib qolmasin: timeout + JSON bo'lmagan javobda o'zbekcha xato
  async function fetchJson(path, opts = {}, timeoutMs = 75000) {
    /* b200: LB javob bermasa zaxira serverlar (faqat GET qayta uriniladi) */
    const bases = [...new Set([apiBase(), 'https://cludecustomerbackend.onrender.com', 'https://ravioli-unruly-butterfly.abasthan.app'])];
    const isGet = !opts.method || String(opts.method).toUpperCase() === 'GET';
    let lastErr = null;
    for (let attempt = 0; attempt < bases.length; attempt++) {
    const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(bases[attempt] + path, { ...opts, signal: ctrl.signal });
      const text = await res.text(); let d = null; try { d = JSON.parse(text); } catch (e) {}
      if (!d) throw new Error(localizeAiMsg('Server javobi tushunarsiz (' + res.status + '). Birozdan keyin qayta urining.'));
      if (!res.ok && !d.message) d.message = localizeAiMsg('Server xatosi (' + res.status + '). Qayta urining.');
      return d;
    } catch (e) {
      const network = /Failed to fetch|NetworkError|Load failed/i.test(e.message || '');
      if (e.name === 'AbortError') lastErr = new Error(localizeAiMsg('Tekshirish juda uzoq davom etdi. Internetni tekshirib qayta urining.'));
      else if (network) lastErr = new Error(localizeAiMsg("Serverga ulanib bo'lmadi. Internetni tekshirib qayta urining."));
      else lastErr = e;
      if (isGet && (network || e.name === 'AbortError') && attempt < bases.length - 1) continue;
      throw lastErr;
    } finally { clearTimeout(timer); }
    }
    throw lastErr;
  }
  const LS_KEY = 'cludeAiChat';
  let messages = [];       // backend formati
  let display = [];        // {role, text}
  let configured = false, busy = false, defaults = {}, attached = null;
  let pastedFiles = []; // uzun paste -> fayl chip + R2 upload
  let abortCtl = null, stopRequested = false, confirmResolve = null; // {mime,data,preview,url,name,isImage,textExcerpt}
  let currentChatId = localStorage.getItem('cludeLunaChatId') || null;
  let savedKeys = {}; // provider -> {keyMasked, model} (har provayder kaliti alohida)
  const typedKeys = {}; // provayder almashtirilganda yozilgan kalit yo'qolmasin (faqat xotirada)
  let syncTimer = null;
  // Jonli sinxron (boshqa qurilma): serverdagi oxirgi holat imzosi
  let syncPending = false, pollInFlight = false;
  let lastServerSig = null, lastServerUpdatedAt = null, lastHistorySig = null;
  const chatSig = (d, m) => { try { return JSON.stringify({ d: d || [], m: m || [] }); } catch (e) { return null; } };
  const cleanForSync = () => ({
    messages: messages.slice(-40).map(m => m.images ? { ...m, images: undefined } : m),
    display: display.slice(-80).map(d => d.images ? { ...d, images: d.images.filter(im => !String(im.url || '').startsWith('data:')) } : d)
  });
  const cleanKeyInput = v => String(v || '').replace(/[\s"'`]+/g, '');
  const maskedFor = prov => (savedKeys[prov] && savedKeys[prov].keyMasked) || '';
  // Provayderga mos kalit maydonini ko'rsatish: saqlangan bo'lsa maska, yozilgan bo'lsa o'sha, aks holda bo'sh
  function applyProviderKey(prov) {
    const k = $('aiKey'); if (!k) return;
    if (typedKeys[prov]) { k.type = 'password'; k.value = typedKeys[prov]; }
    else if (maskedFor(prov)) { k.type = 'text'; k.value = maskedFor(prov); }
    else { k.type = 'password'; k.value = ''; }
    k.placeholder = 'Kalitni shu yerga joylashtiring';
    const eye = $('aiKeyEye'); if (eye) eye.innerHTML = icon('eye', 17);
  }
  // Yuboriladigan kalit: maska bo'lsa '' (server shu provayderning saqlanganini oladi)
  function keyToSend(prov) {
    const v = cleanKeyInput($('aiKey').value);
    return (v && v === maskedFor(prov)) ? '' : v;
  }

  try { const saved = JSON.parse(localStorage.getItem(LS_KEY) || '{}'); messages = saved.messages || []; display = saved.display || []; } catch (e) {}
  const persist = (skipSync) => { try {
    const clean = messages.slice(-40).map(m => m.images ? { ...m, images: undefined, content: m.content + ' [rasm yuborildi]' } : m);
    const cleanDisplay = display.slice(-60).map(d => d.images ? { ...d, images: d.images.filter(im => !(String(im.url || '').startsWith('data:') && im.url.length > 600000)) } : d);
    localStorage.setItem(LS_KEY, JSON.stringify({ messages: clean, display: cleanDisplay }));
  } catch (e) {}
  if (!skipSync) scheduleSync();
  };
  // Chatni Supabase'ga sinxronlash (debounce) — eski chatlar panelida ko'rinadi
  function scheduleSync() {
    if (!display.some(m => m.role === 'user')) return;
    syncPending = true;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { syncTimer = null; syncChat(); }, 1200);
  }
  const deletedIds = () => { try { return JSON.parse(localStorage.getItem('cludeLunaDeletedChats') || '[]'); } catch (e) { return []; } };
  const markDeletedLocal = id => { if (!id) return; try { const d = deletedIds().filter(x => x !== id); d.push(id); localStorage.setItem('cludeLunaDeletedChats', JSON.stringify(d.slice(-200))); } catch (e) {} };
  async function syncChat() {
    if (currentChatId && deletedIds().includes(currentChatId)) { syncPending = false; return; }
    if (!display.some(m => m.role === 'user')) { syncPending = !!syncTimer; return; }
    try {
      const { messages: cleanMessages, display: cleanDisplay } = cleanForSync();
      const res = await fetch(apiBase() + '/api/ai/chats', {
        method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
        body: JSON.stringify({ id: currentChatId, display: cleanDisplay, messages: cleanMessages })
      });
      const d = await res.json();
      if (d.deleted) { // chat boshqa joyda o'chirilgan — qayta tiriltirmaymiz
        markDeletedLocal(currentChatId); currentChatId = null; localStorage.removeItem('cludeLunaChatId');
        messages = []; display = []; lastServerSig = null; lastServerUpdatedAt = null;
        try { localStorage.setItem(LS_KEY, JSON.stringify({ messages: [], display: [] })); } catch (e) {}
        renderEmpty(); loadHistory(true); return;
      }
      if (d.success && d.id) {
        currentChatId = d.id; localStorage.setItem('cludeLunaChatId', d.id);
        lastServerSig = chatSig(cleanDisplay, cleanMessages);
      }
    } catch (e) { /* localStorage nusxasi qoladi */ }
    finally { syncPending = !!syncTimer; }
  }


  // SVG iconlar (Lucide uslubi, currentColor) — emoji ishlatilmaydi
  const ICONS = {
    'bot': '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V4"/><circle cx="12" cy="4" r="1"/><circle cx="9" cy="14" r="1" fill="currentColor"/><circle cx="15" cy="14" r="1" fill="currentColor"/><path d="M9 18h6"/>',
    'user-round': '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
    'user-plus': '<circle cx="10" cy="8" r="4"/><path d="M2 21c0-4 3.6-6 8-6 1.5 0 2.9.3 4.1.8"/><path d="M19 14v6M16 17h6"/>',
    'sparkles': '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    'settings': '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    'history': '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3.5 2"/>',
    'messages-square': '<path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z"/><path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1"/>',
    'message-circle': '<path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z"/>',
    'clock': '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    'send': '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
    'message-square': '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    'pencil': '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
    'file': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    'search': '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    'wallet': '<path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2"/><path d="M3 7v10a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14" r="1" fill="currentColor"/>',
    'pen-line': '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    'map-pin': '<path d="M12 21s-7-5.3-7-11a7 7 0 0 1 14 0c0 5.7-7 11-7 11z"/><circle cx="12" cy="10" r="3"/>',
    'check': '<path d="M20 6L9 17l-5-5"/>',
    'x': '<path d="M18 6L6 18M6 6l12 12"/>',
    'triangle-alert': '<path d="M12 3L2 20h20z"/><path d="M12 10v4"/><circle cx="12" cy="17.5" r=".5" fill="currentColor"/>',
    'plus': '<path d="M12 5v14M5 12h14"/>',
    'arrow-up': '<path d="M12 19V5M5 12l7-7 7 7"/>',
    'square': '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
    'eye': '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M3 3l18 18"/><path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.9 3.7M6.6 6.9A16.9 16.9 0 0 0 2 12s3.5 7 10 7c1.5 0 2.9-.4 4.1-1"/>',
    'image': '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
    'image-search': '<rect x="3" y="3" width="15" height="15" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M18 13l-4.5-4.5L4 18"/><circle cx="17" cy="17" r="3.2" fill="var(--bg-card)"/><path d="M19.4 19.4L21.5 21.5"/>',
    'image-plus': '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/><path d="M17 3v4M15 5h4"/>',
    'download': '<path d="M12 3v12M6 10l6 6 6-6"/><path d="M4 21h16"/>',
    'expand': '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
    'list-checks': '<path d="M3 6l2 2 4-4M3 13l2 2 4-4M13 6h8M13 13h8M13 20h8"/><path d="M3 20l2 2 4-4"/>',
    'chevron-down': '<path d="M6 9l6 6 6-6"/>',
    'trash-2': '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 11v6M14 11v6"/>',
    'calendar-check': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 16l2 2 4-4"/>',
    'users': '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5 6.5-5s6.5 1.5 6.5 5"/><path d="M16 5a3.5 3.5 0 0 1 0 7M17.5 15.3c2.3.6 4 2.2 4 4.7"/>',
    'graduation-cap': '<path d="M12 4L2 9l10 5 10-5z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5M22 9v5"/>',
    'briefcase': '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    'book-open': '<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/>',
    'book-plus': '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M12 7v6M9 10h6"/>',
    'bell': '<path d="M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>',
    'bell-plus': '<path d="M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10 20a2.2 2.2 0 0 0 4 0M19 3v4M17 5h4"/>',
    'chart-column': '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    'chart-pie': '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 2.5A9 9 0 0 1 21.5 9H15z"/>',
    'layout-dashboard': '<rect x="3" y="3" width="8" height="10" rx="1"/><rect x="13" y="3" width="8" height="6" rx="1"/><rect x="13" y="11" width="8" height="10" rx="1"/><rect x="3" y="15" width="8" height="6" rx="1"/>',
    'presentation': '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M12 16v3M8 21l4-2 4 2M8 12l3-3 2 2 3-4"/>',
    'refresh': '<path d="M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6"/>',
    'play': '<path d="M6 4l14 8-14 8z"/>',
    'copy': '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    'globe': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
    'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
    'globe': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
    'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
    'paperclip': '<path d="M21 12.5l-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8L13 5a3.7 3.7 0 0 1 5.2 5.2l-8.2 8.2a1.8 1.8 0 0 1-2.6-2.6L15 8.2"/>'
  };
  const icon = (name, size) => `<svg class="ai-ic" width="${size || 18}" height="${size || 18}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.sparkles}</svg>`;
  window.__aiIcon = icon;

  // ── Kod kartasi: qora karta, syntax ranglari, copy, 40+ qatorda fayl ──
  const codeStore = new Map(); // hash -> {code, filename, lang}
  const codeHash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return 'c' + h.toString(36) + '_' + s.length; };
  const LANG_EXT = { jsx: 'jsx', tsx: 'tsx', js: 'js', javascript: 'js', ts: 'ts', typescript: 'ts', css: 'css', html: 'html', json: 'json', py: 'py', python: 'py', sql: 'sql', sh: 'sh', bash: 'sh', md: 'md', txt: 'txt' };
  const LANG_LABEL = { jsx: 'JSX', tsx: 'TSX', js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript', typescript: 'TypeScript', css: 'CSS', html: 'HTML', json: 'JSON', py: 'Python', python: 'Python', sql: 'SQL', sh: 'Shell', bash: 'Shell', md: 'Markdown' };
  function inferFilename(lang, code, hint) {
    if (hint) return hint.split('/').pop();
    const ext = LANG_EXT[lang] || 'txt';
    if (/export default function App|function App\s*\(|const App\s*=/.test(code)) return 'App.' + (ext === 'txt' ? 'jsx' : ext);
    if (lang === 'css') return 'App.css';
    if (lang === 'html' || /<!doctype html/i.test(code)) return 'index.html';
    if (lang === 'py' || lang === 'python') return 'main.py';
    if (lang === 'json') return 'data.json';
    if (/import .* from ['"]react['"]/.test(code)) return 'App.jsx';
    return 'kod.' + ext;
  }
  // Yengil syntax tokenizer (xavfsiz: har token escape qilinadi)
  function highlight(code, lang) {
    const kw = {
      js: 'const let var function return if else for while import from export default new class extends async await try catch throw switch case break continue typeof null undefined true false this',
      css: '', html: '', py: 'def return if elif else for while import from class try except with as pass None True False lambda print in not and or is',
      json: 'true false null'
    };
    const keywords = new Set(((kw[lang] || kw.js) + ' ' + (['jsx','tsx','ts','typescript'].includes(lang) ? kw.js + ' interface type enum' : '')).split(' '));
    const re = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*|<!--[\s\S]*?-->)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(<\/?[A-Za-z][\w.-]*|\/?>)|([A-Za-z_$][\w$-]*)(?=\s*:)|([A-Za-z_$][\w$]*)(?=\s*\()|\b(\d[\d_]*(?:\.\d+)?(?:px|rem|em|%|vh|vw|s|ms)?)\b|([A-Za-z_$][\w$-]*)|([\s\S])/g;
    let out = '', m;
    while ((m = re.exec(code))) {
      const [full, comment, str, tag, prop, fn, num, word] = m;
      if (comment && (lang !== 'css' || comment.startsWith('/*')) && !(comment.startsWith('#') && !['py','python','sh','bash'].includes(lang))) out += `<span class="tk-com">${esc(comment)}</span>`;
      else if (str) out += `<span class="tk-str">${esc(str)}</span>`;
      else if (tag && ['html','jsx','tsx'].includes(lang)) out += `<span class="tk-tag">${esc(tag)}</span>`;
      else if (prop && ['css','json'].includes(lang)) out += `<span class="tk-prop">${esc(prop)}</span>`;
      else if (fn) out += `<span class="tk-fn">${esc(fn)}</span>`;
      else if (num) out += `<span class="tk-num">${esc(num)}</span>`;
      else if (word && keywords.has(word)) out += `<span class="tk-kw">${esc(word)}</span>`;
      else out += esc(full);
    }
    return out;
  }
  const CODE_FILE_LINES = 40; // 40 qatordan ortiq kod avtomatik fayl bo'ladi
  function codeCardHtml(lang, hint, code, streaming, idx) {
    code = code.replace(/\n+$/, '');
    const lines = code ? code.split('\n').length : 0;
    const filename = inferFilename(lang, code, hint);
    const id = codeHash(filename + '\n' + code);
    codeStore.set(id, { code, filename, lang });
    const sizeKb = Math.max(1, Math.round(new Blob([code]).size / 102.4) / 10);
    const gutter = Array.from({ length: lines }, (_, i) => i + 1).join('\n');
    const card = `<div class="ai-code-card" data-code-idx="${idx}">
      <div class="ai-code-head"><span class="ai-code-name">${icon('file', 14)} ${esc(filename)}</span>
      <span class="ai-code-meta">${esc(LANG_LABEL[lang] || lang || t82('Kod'))} · ${t82(lines + ' qator')}</span>
      <span class="ai-code-btns">
        ${lines > 18 ? `<button type="button" class="ai-code-btn ai-code-expand" data-code-expand="${idx}">${t82("Barchasini ko'rsatish")}</button>` : ''}
        <button type="button" class="ai-code-btn" data-code-copy="${id}" aria-label="${t82('Nusxalash')}">${icon('copy', 14)}<span>Copy</span></button>
      </span></div>
      <div class="ai-code-scroll${streaming ? ' streaming' : ''}"><pre class="ai-code-gutter" aria-hidden="true">${gutter}</pre><pre class="ai-code-pre"><code>${highlight(code, lang)}</code></pre></div>
    </div>`;
    // 40 qatordan ortiq tayyor kod — avtomatik fayl ko'rinishida
    if (!streaming && lines > CODE_FILE_LINES) {
      const first = (code.split('\n').find(l => l.trim()) || '').trim().slice(0, 60);
      return `<div class="ai-code-file" data-code-idx="${idx}">
        <div class="ai-code-file-main">${icon('file', 22)}
          <div class="ai-code-file-info"><div class="ai-code-file-name">${esc(filename)}</div>
          <div class="ai-code-file-meta">${esc(first)}<br>${t82(lines + ' qator · ' + sizeKb + ' KB')}</div></div>
          <span class="ai-code-btns">
            <button type="button" class="ai-code-btn" data-code-preview="${idx}">${t82("Ko'rish")}</button>
            <button type="button" class="ai-code-btn" data-code-copy="${id}">${icon('copy', 14)}<span>Copy</span></button>
            <button type="button" class="ai-code-btn ai-code-dl" data-code-download="${id}">${icon('download', 14)}<span>${t82('Yuklab olish')}</span></button>
          </span></div>
        <div class="ai-code-preview" hidden>${card}</div>
      </div>`;
    }
    return card;
  }
  function bindCode(root) {
    if (!root) return;
    bindCharts(root);
    root._codeState = root._codeState || {};
    const applyState = () => {
      root.querySelectorAll('[data-code-idx]').forEach(el => {
        const st = root._codeState[el.dataset.codeIdx] || {};
        const card = el.classList.contains('ai-code-card') ? el : el.querySelector('.ai-code-card');
        if (card) card.classList.toggle('expanded', !!st.expanded);
        const expBtn = el.querySelector('[data-code-expand]');
        if (expBtn) expBtn.textContent = st.expanded ? "Yig'ish" : "Barchasini ko'rsatish";
        const prev = el.querySelector('.ai-code-preview');
        if (prev) prev.hidden = !st.preview;
        const prevBtn = el.querySelector('[data-code-preview]');
        if (prevBtn) prevBtn.textContent = st.preview ? 'Yopish' : "Ko'rish";
      });
      // Stream paytida scroll faqat kod kartasi ichida pastga tushadi
      root.querySelectorAll('.ai-code-scroll.streaming').forEach(sc => { sc.scrollTop = sc.scrollHeight; });
    };
    applyState();
    root.querySelectorAll('[data-code-copy]').forEach(btn => {
      btn.onclick = async () => {
        const rec = codeStore.get(btn.dataset.codeCopy); if (!rec) return;
        try { await navigator.clipboard.writeText(rec.code); }
        catch (e) {
          const ta = document.createElement('textarea'); ta.value = rec.code; document.body.appendChild(ta);
          ta.select(); try { document.execCommand('copy'); } catch (e2) {} ta.remove();
        }
        const span = btn.querySelector('span'); const old = span ? span.textContent : '';
        if (span) span.textContent = 'Nusxalandi';
        btn.classList.add('done');
        setTimeout(() => { if (span) span.textContent = old; btn.classList.remove('done'); }, 1600);
      };
    });
    root.querySelectorAll('[data-code-download]').forEach(btn => {
      btn.onclick = () => {
        const rec = codeStore.get(btn.dataset.codeDownload); if (!rec) return;
        const url = URL.createObjectURL(new Blob([rec.code], { type: 'text/plain;charset=utf-8' }));
        const a = document.createElement('a'); a.href = url; a.download = rec.filename;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      };
    });
    root.querySelectorAll('[data-code-expand]').forEach(btn => {
      btn.onclick = () => {
        const idx = btn.dataset.codeExpand;
        root._codeState[idx] = { ...(root._codeState[idx] || {}), expanded: !(root._codeState[idx] || {}).expanded };
        applyState();
      };
    });
    root.querySelectorAll('[data-code-preview]').forEach(btn => {
      btn.onclick = () => {
        const idx = btn.dataset.codePreview;
        root._codeState[idx] = { ...(root._codeState[idx] || {}), preview: !(root._codeState[idx] || {}).preview };
        applyState();
      };
    });
  }

  // ── Grafik kartasi: o'z SVG renderer (CDN yo'q), line/bar/pie/donut, tooltip, PNG/SVG yuklab olish ──
  const CHART_COLORS = ['#0a84ff', '#ff9f0a', '#ff375f', '#30d158', '#64d2ff', '#ffd60a', '#ff6482', '#ac8e68', '#98989d', '#32ade6'];
  const chartStore = new Map(); // hash -> chart
  function normalizeChartFE(a) {
    if (!a || typeof a !== 'object') return null;
    const typeMap = { line: 'line', chiziqli: 'line', trend: 'line', bar: 'bar', column: 'bar', ustunli: 'bar', pie: 'pie', doiraviy: 'pie', donut: 'donut', doughnut: 'donut', halqa: 'donut' };
    const type = typeMap[String(a.type || a.chartType || a.kind || 'bar').toLowerCase()] || 'bar';
    const toNums = arr => (Array.isArray(arr) ? arr : []).map(v => {
      if (v && typeof v === 'object') v = v.value ?? v.y ?? v.amount ?? v.data;
      const n = Number(String(v ?? '').replace(/\s/g, '').replace(',', '.').replace(/[^\d.-]/g, ''));
      return isFinite(n) ? n : 0;
    }).slice(0, 60);
    let labels = a.labels || a.categories || a.x || a.names || [];
    labels = (Array.isArray(labels) ? labels : []).map(x => String((x && typeof x === 'object') ? (x.label ?? x.name ?? x.x ?? '') : x).slice(0, 40)).slice(0, 60);
    let series = a.series || a.datasets || a.lines || null;
    if (!Array.isArray(series) || !series.length) {
      const data = toNums(a.data || a.values || a.y || a.amounts);
      series = data.length ? [{ name: a.seriesName || '', data }] : [];
    }
    series = series.slice(0, 6).map(s => Array.isArray(s)
      ? { name: '', data: toNums(s) }
      : { name: String(s?.name || s?.label || '').slice(0, 60), data: toNums(s?.data || s?.values || s?.y) }).filter(s => s.data.length);
    const n = Math.max(labels.length, ...series.map(s => s.data.length), 0);
    if (!series.length || !n) return null;
    if (!labels.length) labels = Array.from({ length: n }, (_, i) => String(i + 1));
    labels = labels.slice(0, n);
    series.forEach(s => { while (s.data.length < labels.length) s.data.push(0); s.data = s.data.slice(0, labels.length); });
    if (type === 'pie' || type === 'donut') series = [series[0]];
    return { type, title: String(a.title || a.name || 'Grafik').slice(0, 120), labels, series, unit: String(a.unit || '').slice(0, 20) };
  }
  const fmtFull = (v, unit) => {
    const s = Math.abs(v) >= 1000 || Number.isInteger(v)
      ? Math.round(v).toLocaleString('ru-RU').replace(/,/g, ' ')
      : String(Math.round(v * 100) / 100).replace('.', ',');
    return unit ? s + ' ' + unit : s;
  };
  const fmtAxis = v => {
    const a = Math.abs(v);
    const trim = x => String(Math.round(x * 100) / 100).replace('.', ',');
    if (a >= 1e9) return trim(v / 1e9) + ' ' + ({ru:'млрд',en:'B'}[uiLang82()] || 'mlrd');
    if (a >= 1e6) return trim(v / 1e6) + ' ' + ({ru:'млн',en:'M'}[uiLang82()] || 'mln');
    if (a >= 1e4) return trim(v / 1e3) + ' ' + ({ru:'тыс.',en:'K'}[uiLang82()] || 'ming');
    return trim(v);
  };
  function niceTicks(min, max, count) {
    if (min === max) { min -= 1; max += 1; }
    const span = max - min, step0 = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => span / s <= count) || 10 * mag;
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const ticks = [];
    for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 1e9) / 1e9);
    return { lo, hi, ticks };
  }
  function chartSvg(chart) {
    const W = 720, H = 360;
    const tip = (label, name, v) => esc(`${label}${name ? ' · ' + name : ''}: ${fmtFull(v, chart.unit)}`);
    if (chart.type === 'pie' || chart.type === 'donut') {
      const data = chart.series[0].data.map(v => Math.max(0, v));
      const total = data.reduce((s, v) => s + v, 0) || 1;
      const cx = 250, cy = 180, R = 138, r = chart.type === 'donut' ? 76 : 0;
      let ang = -Math.PI / 2, paths = '', labelsSvg = '';
      data.forEach((v, i) => {
        const frac = v / total, a2 = ang + frac * Math.PI * 2;
        const col = CHART_COLORS[i % CHART_COLORS.length];
        const pct = Math.round(frac * 1000) / 10;
        if (frac >= 0.999) {
          paths += r
            ? `<path d="M ${cx - R} ${cy} a ${R} ${R} 0 1 0 ${2 * R} 0 a ${R} ${R} 0 1 0 ${-2 * R} 0 M ${cx - r} ${cy} a ${r} ${r} 0 1 1 ${2 * r} 0 a ${r} ${r} 0 1 1 ${-2 * r} 0" fill="${col}" fill-rule="evenodd" data-tip="${tip(chart.labels[i], '', v)} (${String(pct).replace('.', ',')}%)"/>`
            : `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${col}" data-tip="${tip(chart.labels[i], '', v)} (${String(pct).replace('.', ',')}%)"/>`;
        } else if (frac > 0) {
          const x1 = cx + R * Math.cos(ang), y1 = cy + R * Math.sin(ang);
          const x2 = cx + R * Math.cos(a2), y2 = cy + R * Math.sin(a2);
          const large = frac > 0.5 ? 1 : 0;
          const d = r
            ? `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L ${(cx + r * Math.cos(a2)).toFixed(1)} ${(cy + r * Math.sin(a2)).toFixed(1)} A ${r} ${r} 0 ${large} 0 ${(cx + r * Math.cos(ang)).toFixed(1)} ${(cy + r * Math.sin(ang)).toFixed(1)} Z`
            : `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
          paths += `<path d="${d}" fill="${col}" stroke="var(--bg-card)" stroke-width="2" data-tip="${tip(chart.labels[i], '', v)} (${String(pct).replace('.', ',')}%)"/>`;
        }
        if (frac >= 0.06) {
          const mid = (ang + a2) / 2, lr = r ? (R + r) / 2 : R * 0.62;
          const lx = cx + lr * Math.cos(mid), ly = cy + lr * Math.sin(mid);
          labelsSvg += `<text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="middle" class="ai-chart-slice">${esc(fmtAxis(v))}</text><text x="${lx.toFixed(1)}" y="${(ly + 14).toFixed(1)}" text-anchor="middle" class="ai-chart-slice">(${String(pct).replace('.', ',')}%)</text>`;
        }
        ang = a2;
      });
      const legend = data.map((v, i) => {
        const pct = String(Math.round(v / total * 1000) / 10).replace('.', ',');
        const y = 56 + i * 30;
        return `<g data-tip="${tip(chart.labels[i], '', v)} (${pct}%)"><circle cx="452" cy="${y - 4}" r="6" fill="${CHART_COLORS[i % CHART_COLORS.length]}"/><text x="466" y="${y}" class="ai-chart-legend">${esc(chart.labels[i])}: ${pct}%</text></g>`;
      }).join('');
      const center = r ? `<text x="${cx}" y="${cy - 2}" text-anchor="middle" class="ai-chart-center">${esc(fmtAxis(total))}</text><text x="${cx}" y="${cy + 18}" text-anchor="middle" class="ai-chart-axis">${esc(chart.unit ? t82(chart.unit) : t82('jami'))}</text>` : '';
      return `<svg class="ai-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(chart.title)}">${paths}${labelsSvg}${center}${legend}</svg>`;
    }
    // line / bar
    const padL = 74, padR = 18, padT = 26, padB = 52;
    const iw = W - padL - padR, ih = H - padT - padB;
    const all = chart.series.flatMap(s => s.data);
    let min = Math.min(...all), max = Math.max(...all);
    if (chart.type === 'bar') { min = Math.min(0, min); max = Math.max(0, max); }
    else if (min > 0) min = Math.max(0, min - (max - min) * 0.15);
    const { lo, hi, ticks } = niceTicks(min, max, 5);
    const y = v => padT + ih - (v - lo) / (hi - lo) * ih;
    const n = chart.labels.length;
    const slot = iw / Math.max(1, n);
    const xC = i => padL + slot * (i + 0.5);
    let grid = '', yLabels = '';
    ticks.forEach(v => {
      grid += `<line x1="${padL}" y1="${y(v).toFixed(1)}" x2="${W - padR}" y2="${y(v).toFixed(1)}" class="ai-chart-grid"/>`;
      yLabels += `<text x="${padL - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end" class="ai-chart-axis">${esc(fmtAxis(v))}</text>`;
    });
    const every = Math.ceil(n / 12);
    const rotate = n > 8 || chart.labels.some(l => l.length > 7);
    let xLabels = '';
    chart.labels.forEach((l, i) => {
      if (i % every) return;
      xLabels += rotate
        ? `<text x="${xC(i).toFixed(1)}" y="${H - padB + 16}" text-anchor="end" transform="rotate(-28 ${xC(i).toFixed(1)} ${H - padB + 16})" class="ai-chart-axis">${esc(l)}</text>`
        : `<text x="${xC(i).toFixed(1)}" y="${H - padB + 20}" text-anchor="middle" class="ai-chart-axis">${esc(l)}</text>`;
    });
    let body = '';
    const showVals = n * chart.series.length <= 14;
    chart.series.forEach((s, si) => {
      const col = CHART_COLORS[si % CHART_COLORS.length];
      if (chart.type === 'bar') {
        const bw = Math.min(54, slot * 0.72 / chart.series.length);
        s.data.forEach((v, i) => {
          const bx = xC(i) - bw * chart.series.length / 2 + si * bw;
          const top = y(Math.max(v, 0)), bot = y(Math.min(v, 0));
          body += `<rect x="${bx.toFixed(1)}" y="${top.toFixed(1)}" width="${Math.max(2, bw - 3).toFixed(1)}" height="${Math.max(1, bot - top).toFixed(1)}" rx="4" fill="${col}" data-tip="${tip(chart.labels[i], s.name, v)}"/>`;
          if (showVals) body += `<text x="${(bx + bw / 2).toFixed(1)}" y="${(top - 6).toFixed(1)}" text-anchor="middle" class="ai-chart-val">${esc(fmtAxis(v))}</text>`;
        });
      } else {
        const pts = s.data.map((v, i) => [xC(i), y(v)]);
        if (chart.series.length === 1 && pts.length > 1) {
          body += `<path d="M ${pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ')} L ${pts[pts.length - 1][0].toFixed(1)} ${y(lo).toFixed(1)} L ${pts[0][0].toFixed(1)} ${y(lo).toFixed(1)} Z" fill="${col}" opacity="0.13"/>`;
        }
        body += `<polyline points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
        pts.forEach((p, i) => {
          body += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="${col}" stroke="var(--bg-card)" stroke-width="1.6" data-tip="${tip(chart.labels[i], s.name, s.data[i])}"/>`;
          if (showVals && (i % every === 0 || i === pts.length - 1)) body += `<text x="${p[0].toFixed(1)}" y="${(p[1] - 10).toFixed(1)}" text-anchor="middle" class="ai-chart-val">${esc(fmtAxis(s.data[i]))}</text>`;
        });
      }
    });
    const unitLabel = chart.unit ? `<text x="${padL}" y="16" class="ai-chart-axis">${esc(chart.unit)}</text>` : '';
    const legend = chart.series.length > 1 ? chart.series.map((s, si) =>
      `<g transform="translate(${padL + 90 + si * 170},8)"><circle cx="6" cy="6" r="6" fill="${CHART_COLORS[si % CHART_COLORS.length]}"/><text x="18" y="11" class="ai-chart-legend">${esc(s.name ? t82(s.name) : t82('Qator ' + (si + 1)))}</text></g>`).join('') : '';
    return `<svg class="ai-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(chart.title)}">${grid}${yLabels}${unitLabel}${legend}${body}${xLabels}<line x1="${padL}" y1="${y(Math.max(lo, Math.min(0, hi))).toFixed(1)}" x2="${W - padR}" y2="${y(Math.max(lo, Math.min(0, hi))).toFixed(1)}" class="ai-chart-zero"/></svg>`;
  }
  function chartCardHtml(rawChart) {
    const chart = normalizeChartFE(rawChart);
    if (!chart) return '';
    const id = codeHash('chart\n' + JSON.stringify(chart));
    chartStore.set(id, chart);
    const typeUz = { line: 'Chiziqli', bar: 'Ustunli', pie: 'Doiraviy', donut: 'Halqa' }[chart.type];
    return `<div class="ai-chart-card" data-chart-id="${id}">
      <div class="ai-chart-head"><span class="ai-chart-title">${icon('chart-pie', 15)} ${esc(chart.title)}</span>
      <span class="ai-chart-meta">${t82(typeUz + ' grafik')}</span>
      <span class="ai-code-btns">
        <button type="button" class="ai-chart-btn" data-chart-png="${id}">${icon('download', 13)}<span>PNG</span></button>
        <button type="button" class="ai-chart-btn" data-chart-svg="${id}">${icon('download', 13)}<span>SVG</span></button>
      </span></div>
      <div class="ai-chart-body">${chartSvg(chart)}<div class="ai-chart-tip" hidden></div></div>
    </div>`;
  }
  function standaloneSvg(card) {
    const svg = card.querySelector('.ai-chart-svg');
    if (!svg) return null;
    const cs = getComputedStyle(document.documentElement);
    const v = name => (cs.getPropertyValue(name) || '').trim();
    let s = new XMLSerializer().serializeToString(svg);
    s = s.replace(/var\(--bg-card\)/g, v('--bg-card') || '#ffffff')
      .replace(/var\(--text-primary\)/g, v('--text-primary') || '#111111')
      .replace(/var\(--text-secondary\)/g, v('--text-secondary') || '#555555')
      .replace(/var\(--text-muted\)/g, v('--text-muted') || '#888888')
      .replace(/var\(--border-color\)/g, v('--border-color') || '#dddddd');
    const chart = chartStore.get(card.dataset.chartId);
    const style = `<style>.ai-chart-axis{font:13px sans-serif;fill:${v('--text-muted') || '#888'}}.ai-chart-legend{font:14px sans-serif;fill:${v('--text-primary') || '#111'}}.ai-chart-val{font:600 12px sans-serif;fill:${v('--text-secondary') || '#555'}}.ai-chart-grid{stroke:${v('--border-color') || '#ddd'};stroke-width:1}.ai-chart-zero{stroke:${v('--text-muted') || '#888'};stroke-width:1.4}.ai-chart-slice{font:700 14px sans-serif;fill:#fff}.ai-chart-center{font:700 24px sans-serif;fill:${v('--text-primary') || '#111'}}</style>`;
    s = s.replace(/<svg /, `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="720" `);
    s = s.replace(/(<svg[^>]*>)/, `$1<rect width="720" height="360" fill="${v('--bg-card') || '#ffffff'}"/>${style}<text x="24" y="30" style="font:700 19px sans-serif;fill:${v('--text-primary') || '#111'}">${esc(chart?.title || 'Grafik')}</text>`);
    return s;
  }
  function bindCharts(root) {
    if (!root) return;
    root.querySelectorAll('.ai-chart-card').forEach(card => {
      const tipEl = card.querySelector('.ai-chart-tip');
      const bodyEl = card.querySelector('.ai-chart-body');
      card.querySelectorAll('[data-tip]').forEach(el => {
        const show = ev => {
          if (!tipEl || !bodyEl) return;
          tipEl.textContent = el.dataset.tip;
          tipEl.hidden = false;
          const br = bodyEl.getBoundingClientRect();
          const px = (ev.touches?.[0]?.clientX ?? ev.clientX) - br.left;
          const py = (ev.touches?.[0]?.clientY ?? ev.clientY) - br.top;
          tipEl.style.left = Math.max(6, Math.min(px + 12, br.width - tipEl.offsetWidth - 6)) + 'px';
          tipEl.style.top = Math.max(6, py - tipEl.offsetHeight - 10) + 'px';
        };
        el.addEventListener('mousemove', show);
        el.addEventListener('click', show);
        el.addEventListener('touchstart', show, { passive: true });
        el.addEventListener('mouseleave', () => { if (tipEl) tipEl.hidden = true; });
      });
      const dl = (blob, name) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      };
      const fname = ext => ((chartStore.get(card.dataset.chartId)?.title || 'grafik').replace(/[^\wа-яёА-ЯЁ-]+/gi, '_').slice(0, 50) || 'grafik') + '.' + ext;
      const svgBtn = card.querySelector('[data-chart-svg]');
      if (svgBtn) svgBtn.onclick = () => { const s = standaloneSvg(card); if (s) dl(new Blob([s], { type: 'image/svg+xml;charset=utf-8' }), fname('svg')); };
      const pngBtn = card.querySelector('[data-chart-png]');
      if (pngBtn) pngBtn.onclick = () => {
        const s = standaloneSvg(card); if (!s) return;
        const url = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml;charset=utf-8' }));
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas'); canvas.width = 1440; canvas.height = 720;
          canvas.getContext('2d').drawImage(img, 0, 0, 1440, 720);
          URL.revokeObjectURL(url);
          canvas.toBlob(b => { if (b) dl(b, fname('png')); }, 'image/png');
        };
        img.src = url;
      };
    });
  }

  // Markdown (xavfsiz: avval escape) — sarlavha, ro'yxat, jadval, summa uzilmaydi
  function md(text, final) {
    const lines = String(text ?? '').replace(/^[ \t`]*\b(?:poof|web|search|add|edit|delete|mark|list|get|make|generate|chart|reports|dashboard|attendance)_[a-z_]+\s*\([^\n]*\)[ \t`]*$/gim, '').split('\n'); let html = '', inList = null, inTable = false, tableRow = 0, tableCols = [], codeIdx = 0;
    const inline = s => s
      .replace(/!\[([^\]]*)\]\((https:\/\/[^)\s]+|data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+)\)/g, (m, alt, url) => `<img class="ai-md-img" src="${url}" alt="${alt}" loading="lazy" data-zoom="${url}">`)
      .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\[(\d{1,2})\]/g, (m, n) => '<button type="button" class="ai-cite" data-cite="' + n + '" title="' + t82('Manba ' + n) + '">' + n + '</button>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^\n*]+)\*/g, '$1<em>$2</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/(\d[\d ]*\d|\d+)\s*(so(?:'|&#39;)m|som|%)/gi, '<span class="ai-amount">$1 $2</span>')
      .replace(/(\+998[\d ]{9,})/g, '<span class="ai-amount">$1</span>');
    const closeTable = () => { if (inTable) { html += '</tbody></table></div>'; inTable = false; } };
    const closeList = () => { if (inList) { html += `</${inList}>`; inList = null; } };
    for (let li2 = 0; li2 < lines.length; li2++) {
      const rawLine = lines[li2];
      const fence = rawLine.match(/^\s*```\s*([A-Za-z0-9+#-]+)?\s*(?::\s*(\S+)|\s+(\S+))?\s*$/);
      if (fence) {
        closeList(); closeTable();
        const lang = (fence[1] || '').toLowerCase();
        const hint = fence[2] || fence[3] || '';
        const buf = []; let closed = false;
        while (++li2 < lines.length) {
          if (/^\s*```\s*$/.test(lines[li2])) { closed = true; break; }
          buf.push(lines[li2]);
        }
        if (lang === 'chart') {
          if (!closed && !final) { html += '<div class="ai-chart-loading">Grafik tayyorlanyapman...</div>'; continue; }
          try {
            const parsed = JSON.parse(buf.join('\n'));
            const card = chartCardHtml(parsed);
            if (card) { html += card; continue; }
          } catch (e) { /* JSON xato bo'lsa kod kartasi chiqadi */ }
        }
        html += codeCardHtml(lang, hint, buf.join('\n'), !closed && !final, codeIdx++);
        continue;
      }
      const line = esc(rawLine);
      if (/^\s*\|.*\|\s*$/.test(line)) {
        closeList();
        const cells = line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        if (cells.every(c => /^[-: ]+$/.test(c))) continue;
        if (!inTable) { html += '<div class="ai-table-wrap"><table>'; inTable = true; tableRow = 0; tableCols = []; }
        if (tableRow === 0) {
          tableCols = cells.map(c => { const h = c.toLowerCase(); return /ism|name|f\.i|фио|имя/.test(h) ? 'name' : /telefon|phone|телефон/.test(h) ? 'phone' : /holat|status|статус|состояние/.test(h) ? 'status' : /summa|amount|narx|сумма|цена/.test(h) ? 'amount' : /^(№|#|no\.?)$/.test(h) ? 'num' : ''; });
          html += '<thead><tr>' + cells.map((c, i) => `<th class="ai-col-${tableCols[i] || 'text'}">${inline(c)}</th>`).join('') + '</tr></thead><tbody>';
        } else {
          html += '<tr>' + cells.map((c, i) => {
            const col = tableCols[i] || '';
            let v = inline(c);
            if (col === 'status' && c && c !== '—') { const ok = /faol|active|актив/i.test(c); v = `<span class="ai-status-pill${ok ? ' ok' : ''}">${v}</span>`; }
            if (col === 'phone' && /^\+?[\d ]{7,}$/.test(c)) v = `<a class="ai-phone-link" href="tel:${c.replace(/[^+\d]/g, '')}">${v}</a>`;
            return `<td class="ai-col-${col || 'text'}">${v}</td>`;
          }).join('') + '</tr>';
        }
        tableRow++; continue;
      }
      closeTable();
      const h = line.match(/^\s*(#{1,3})\s+(.*)/);
      if (h) { closeList(); const lv = h[1].length + 2; html += `<h${lv} class="ai-h">${inline(h[2])}</h${lv}>`; continue; }
      if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { closeList(); html += '<hr class="ai-hr">'; continue; }
      const q = line.match(/^\s*&gt;\s?(.*)/);
      if (q) { closeList(); html += `<blockquote class="ai-quote">${inline(q[1])}</blockquote>`; continue; }
      const li = line.match(/^\s*[-•]\s+(.*)/), oli = line.match(/^\s*\d+[.)]\s+(.*)/);
      if (li || oli) {
        const tag = li ? 'ul' : 'ol';
        if (inList !== tag) { closeList(); html += `<${tag} class="ai-list">`; inList = tag; }
        html += `<li>${inline((li || oli)[1])}</li>`; continue;
      }
      closeList();
      if (line.trim()) html += `<p>${inline(line)}</p>`;
    }
    closeList(); closeTable();
    return html;
  }

  const box = () => $('aiMessages');
  const scrollDown = () => { const b = box(); if (b) b.scrollTop = b.scrollHeight; };
  function openLightbox(url) {
    let lb = $('aiLightbox');
    if (!lb) { lb = document.createElement('div'); lb.id = 'aiLightbox'; lb.className = 'ai-lightbox'; lb.innerHTML = '<button type="button" class="ai-lightbox-x" aria-label="Yopish"></button><img alt="Rasm">'; document.body.appendChild(lb); lb.onclick = () => lb.classList.remove('open'); }
    lb.querySelector('.ai-lightbox-x').innerHTML = icon('x', 20);
    lb.querySelector('img').src = url; lb.classList.add('open');
  }
  function bindZoom(root) {
    root.querySelectorAll('[data-zoom]').forEach(el => { el.onclick = () => openLightbox(el.dataset.zoom); });
    root.querySelectorAll('[data-zoom-btn]').forEach(el => { el.onclick = () => openLightbox(el.dataset.zoomBtn); });
  }

  // Yuborish tugmasi: bo'sh vaqtda dumaloq strelka, Luna ishlayotganda kvadrat Stop
  function setSendState(isBusy) {
    const b = $('aiSend'); if (!b) return;
    b.classList.toggle('stop', !!isBusy);
    b.innerHTML = icon(isBusy ? 'square' : 'arrow-up', isBusy ? 17 : 19);
    b.setAttribute('aria-label', isBusy ? "To'xtatish" : 'Yuborish');
    b.title = isBusy ? "To'xtatish" : 'Yuborish';
    if (window.__lunaAvatarState) window.__lunaAvatarState(isBusy ? 'thinking' : 'idle');
  }
  function stopGeneration() {
    if (!busy) return;
    stopRequested = true;
    if (confirmResolve) confirmResolve(false);
    if (abortCtl) abortCtl.abort();
  }

  function renderEmpty() {
    box().innerHTML = `
    <div class="ai-empty">
      <div class="ai-luna-hero"><img class="luna-logo-img" src="assets/luna-logo.png?v=20261216b63" alt="Luna"></div>
      <p>CRM bo'yicha savol bering yoki buyruq yozing — Luna reja tuzib, qadam-baqadam bajaradi va har bir qadamni ko'rsatib turadi.</p>
      ${configured ? `<div class="ai-chips">
        ${[['triangle-alert', "Qarzdorlarni ko'rsat"], ['calendar-check', 'Bugungi davomat qanday?'], ['chart-column', 'Shu oy daromad qancha?'], ['chart-pie', "To'lov usullari ulushini grafik qil"], ['image-search', 'Toshkent rasmini topib ber'], ['image-plus', "O'quv markazi uchun rasm generatsiya qil"], ['messages-square', "Poof chatlarimni ko'rsat"], ['message-circle', "Poofda kimdir xabar yozdimi, tekshir"], ['clock', "Soat 22:47 da Poofda clude_crm ga 'Poof' deb yozib qo'y"]].map(([ic, c]) => `<button class="ai-chip" data-chip="${esc(t82(c))}">${icon(ic, 15)}${esc(t82(c))}</button>`).join('')}
      </div>` : `<div class="ai-setup">
        <strong>Avval AI ni ulang (bepul):</strong>
        <ol>
          <li><b>Groq (bepul, tez):</b> console.groq.com → API Keys → Create API Key</li>
          <li><b>Gemini (bepul):</b> aistudio.google.com → Get API key → Create API key</li>
          <li>Kalitni nusxalab, shu yerdagi sozlamalarga joylashtiring</li>
        </ol>
        <button class="ai-btn ai-btn-primary" id="aiOpenSettings2">${icon('settings', 16)} Kalit kiritish</button>
      </div>`}
    </div>`;
    box().querySelectorAll('[data-chip]').forEach(b => b.onclick = () => send(b.dataset.chip));
    const s = $('aiOpenSettings2'); if (s) s.onclick = openSettings;
  }

  // Manbalar: bitta ixcham pill, yopiq turadi — bosilsa ochiladi (hammasi birdan ochilmaydi)
  function sourcesCardHtml(sources, open) {
    if (!sources?.length) return '';
    const fav = d => `<img class="ai-source-fav" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(d)}&sz=64" alt="" loading="lazy" onerror="this.outerHTML='<span class=\'ai-source-ava mini\'>${esc((d||'?').charAt(0).toUpperCase())}</span>'">`;
    const avas = [...new Set(sources.map(s => s.domain || '?'))].slice(0, 4).map(fav).join('');
    return `<div class="ai-sources${open ? ' open' : ''}">
      <button type="button" class="ai-sources-head" aria-expanded="${open ? 'true' : 'false'}">${icon('globe', 15)}<span>Manbalar · ${sources.length} ta</span><span class="ai-sources-avas">${avas}</span><span class="chev">${icon('chevron-down', 15)}</span></button>
      <div class="ai-sources-body"${open ? '' : ' hidden'}>` +
      sources.map(src => `<a class="ai-source" data-source-n="${src.n}" href="${esc(src.url)}" target="_blank" rel="noopener">
        <span class="ai-source-ava fav-wrap">${fav(src.domain || '?')}</span>
        <span class="ai-source-body"><span class="ai-source-top"><b>[${src.n}]</b> ${esc(src.domain || '')}${src.source ? ' · ' + esc(src.source) : ''}</span>
        <span class="ai-source-title">${esc(src.title || src.url)}</span>
        ${src.snippet ? `<span class="ai-source-snip">${esc(src.snippet)}</span>` : ''}</span>
      </a>`).join('') + '</div></div>';
  }
  function bindSources(root, onToggle) {
    root.querySelectorAll('.ai-sources-head').forEach(head => {
      head.onclick = () => {
        const box = head.closest('.ai-sources');
        const open = !box.classList.contains('open');
        box.classList.toggle('open', open);
        head.setAttribute('aria-expanded', open ? 'true' : 'false');
        const body = box.querySelector('.ai-sources-body');
        if (body) body.hidden = !open;
        if (onToggle) onToggle(open);
      };
    });
  }
  function bindCites(root) {
    root.querySelectorAll('[data-cite]').forEach(btn => {
      btn.onclick = () => {
        const bubble = root.closest('.ai-bubble') || root;
        const box = bubble.querySelector('.ai-sources');
        if (box && !box.classList.contains('open')) box.querySelector('.ai-sources-head')?.click();
        const card = bubble.querySelector(`[data-source-n="${btn.dataset.cite}"]`);
        if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); card.classList.add('flash'); setTimeout(() => card.classList.remove('flash'), 1400); }
      };
    });
  }

  function addBubble(role, text) {
    const empty = box().querySelector('.ai-empty'); if (empty) empty.remove();
    const wrap = document.createElement('div');
    wrap.className = 'ai-msg ' + role;
    wrap.innerHTML = `<div class="ai-avatar ${role === 'user' ? '' : 'luna'}">${role === 'user' ? icon('user-round', 17) : '<img src="assets/luna-sparkle.png?v=20261216b63" alt="Luna">'}</div><div class="ai-bubble"></div>`;
    const bubEl = wrap.querySelector('.ai-bubble');
    bubEl.innerHTML = role === 'user' ? esc(text).replace(/\n/g, '<br>') : md(text, true);
    if (role !== 'user') { bindCode(bubEl); bindCites(bubEl); }
    box().appendChild(wrap); scrollDown();
    return wrap.querySelector('.ai-bubble');
  }

  // Jonli faoliyat bloki: reja + qadamlar. Har bir hodisa turn yozuviga yozilib darhol saqlanadi —
  // xato/limit bo'lsa ham bajarilgan ishlar yo'qolmaydi, sahifa yangilansa ham tiklanadi.
  function newActivity(turn) {
    turn = turn || { role: 'assistant', plan: [], steps: [], answer: '', error: '', images: [], charts: [], confirmations: [], interrupted: false, userText: '' };
    turn.plan = turn.plan || []; turn.steps = turn.steps || []; turn.images = turn.images || []; turn.charts = turn.charts || []; turn.confirmations = turn.confirmations || []; turn.sources = turn.sources || [];
    const empty = box().querySelector('.ai-empty'); if (empty) empty.remove();
    const wrap = document.createElement('div');
    wrap.className = 'ai-msg assistant';
    wrap.innerHTML = `<div class="ai-avatar luna"><img src="assets/luna-sparkle.png?v=20261216b63" alt="Luna"></div>
      <div class="ai-bubble" style="flex:1;min-width:0">
        <div class="ai-activity open" hidden>
          <button class="ai-activity-head" type="button">${icon('list-checks', 16)}<span class="ai-act-title">${t82('Ishlayapman...')}</span><span class="chev">${icon('chevron-down', 16)}</span></button>
          <div class="ai-act-body"><div class="ai-plan" hidden></div><div class="ai-timeline"></div><div class="ai-thinking"><span class="ai-spin"></span><span class="ai-think-label">Reja tuzayapman...</span></div></div>
        </div>
        <div class="ai-pending" hidden><span class="ai-spin"></span><span class="ai-pending-label">${t82('Thinking...')}</span><span class="ai-dots"><i></i><i></i><i></i></span></div>
        <div class="ai-answer"></div>
        <div class="ai-summary" hidden></div>
      </div>`;
    box().appendChild(wrap); scrollDown();
    const act = wrap.querySelector('.ai-activity');
    const setCollapsed = (collapsed, save) => {
      act.classList.toggle('open', !collapsed);
      if (save) { turn.collapsed = !!collapsed; persist(); }
    };
    // Sarlavha (chevron ^/v bilan) bosilsa qadamlar ochiladi/yopiladi
    act.querySelector('.ai-activity-head').onclick = () => setCollapsed(act.classList.contains('open'), true);
    let started = Date.now(), waitTimer = null, elapsedTimer = null;
    const startElapsed = () => { if (elapsedTimer) return; const tick = () => { const t = act.querySelector('.ai-act-title'); if (t && !act.hidden) t.textContent = t82('Ishlayapman... ' + Math.floor((Date.now() - started) / 1000) + 's'); }; tick(); elapsedTimer = setInterval(tick, 1000); };
    const stopElapsed = () => { if (elapsedTimer) { clearInterval(elapsedTimer); elapsedTimer = null; } };
    const showAct = () => { act.hidden = false; act.classList.add('open'); turn.collapsed = false; startElapsed(); requestAnimationFrame(scrollDown); }; // jonli: doim ochiq
    const clearWait = () => { if (waitTimer) { clearInterval(waitTimer); waitTimer = null; } };
    // Yagona tozalash nuqtasi: nuqtalar/Thinking/Reja indikatorlari bir joydan o'chadi.
    // (CSS display:flex [hidden]ni bosib ketgani uchun inline display ham aniq qo'yiladi.)
    const clearLoading = () => {
      clearWait();
      const pend = wrap.querySelector('.ai-pending');
      if (pend) { pend.hidden = true; pend.style.display = 'none'; pend.classList.remove('simple'); }
      const t = act.querySelector('.ai-thinking'); if (t) t.style.display = 'none';
    };
    const api = {
      turn,
      onContinue: null,
      startPending(simple, factual) {
        const pend = wrap.querySelector('.ai-pending'); if (!pend) return;
        if (!simple) {
          // Vazifa: jarayon DARHOL ko'rinadi — ochiq faoliyat kartasi + jonli taymer,
          // reja/qadamlar kelishi bilan shu kartaga qo'shilib boradi (tayyor bo'lgach emas).
          pend.hidden = true; pend.style.display = 'none';
          showAct();
          const t = act.querySelector('.ai-thinking'); t.style.display = '';
          t.querySelector('.ai-think-label').textContent = factual ? 'Internetdan qidiryapman · Google Search...' : 'Reja tuzayapman...';
          scrollDown(); return;
        }
        pend.hidden = false; pend.style.display = '';
        pend.classList.add('simple');
        pend.querySelector('.ai-pending-label').textContent = '';
        scrollDown();
      },
      hidePending() { clearLoading(); },
      plan(steps, replay) {
        this.hidePending(); showAct();
        turn.plan = steps;
        const p = act.querySelector('.ai-plan'); p.hidden = false;
        p.innerHTML = steps.map((x, i) => `<div class="ai-plan-step" data-i="${i}"><span class="box"></span><span>${esc(x)}</span></div>`).join('');
        if (!replay) { this.thinking('Bajarayapman...'); persist(); }
        scrollDown();
      },
      planProgress(doneCount) {
        act.querySelectorAll('.ai-plan-step').forEach((el, i) => {
          el.classList.toggle('done', i < doneCount);
          el.classList.toggle('active', i === doneCount);
          el.querySelector('.box').innerHTML = i < doneCount ? icon('check', 11) : '';
        });
      },
      thinking(label) {
        // Javob yozila boshlagan bo'lsa Thinking qolmaydi; qadamlar boshlangach "Reja tuzayapman" ham chiqmaydi
        if (turn.answer) { clearLoading(); return; }
        if ((turn.steps.length || turn.plan.length) && /^Reja tuzayapman/.test(label || '')) label = 'Davom etyapman...';
        // Haqiqiy reja/qadam kelguncha "Thinking..." ko'rinadi; kelgach lentadagi yozuv yangilanadi
        if (act.hidden) { const pend = wrap.querySelector('.ai-pending'); if (pend && pend.classList.contains('simple')) { scrollDown(); return; } showAct(); }
        clearWait(); const t = act.querySelector('.ai-thinking'); t.style.display = ''; t.querySelector('.ai-think-label').textContent = label; scrollDown();
      },
      stepProgress(ev) { showAct();
        // Qidiruv qayerdan ketayotgani jonli yangilanadi (masalan: Bing tayyor: 35 ta rasm)
        const el = act.querySelector(`.ai-step.running[data-tool="${ev.tool}"]`) || act.querySelector('.ai-step.running');
        if (!el) return;
        if (ev.label) el.querySelector('.ai-step-summary').textContent = ev.label;
        if (ev.source) el.querySelector('.ai-step-source').innerHTML = icon('map-pin', 12) + ' ' + esc(ev.source);
        scrollDown();
      },
      wait(seconds) {
        this.hidePending(); showAct();
        clearWait();
        let left = Math.max(1, Math.round(seconds || 20));
        const t = act.querySelector('.ai-thinking'); t.style.display = '';
        const label = () => { t.querySelector('.ai-think-label').textContent = `Limit: ${left} soniya kutib qayta urinyapman...`; };
        label(); scrollDown();
        waitTimer = setInterval(() => { left--; if (left <= 0) { clearWait(); t.querySelector('.ai-think-label').textContent = 'Qayta urinyapman...'; } else label(); }, 1000);
      },
      note(message, replay) {
        // Model almashishi kabi tizim xabari — lentada qadam bo'lib qoladi
        const rec = { tool: '_note', icon: 'refresh', label: message, source: 'AI agent', status: 'ok', summary: '', durationMs: 0 };
        if (!replay) { turn.steps.push(rec); persist(); }
        const el = this.stepStart({ tool: '_note', icon: 'refresh', label: message, source: 'AI agent', args: {} }, true);
        this.stepEnd({ tool: '_note', ok: true, summary: '', durationMs: 0 }, el, turn.steps.filter(x => x.status === 'ok').length, true);
      },
      stepStart(ev, replay) {
        this.hidePending(); showAct();
        clearWait();
        // ishlayotgan qadam o'zi ko'rinadi; indikatorlar clearLoading bilan o'chgan
        const argHint = ev.args && (ev.args.query || ev.args.prompt || ev.args.idOrName || ev.args.personIdOrName || ev.args.fullName || ev.args.name);
        if (!replay) { turn.steps.push({ tool: ev.tool, icon: ev.icon || 'sparkles', label: ev.label, source: ev.source || 'CRM', argHint: argHint ? String(argHint).slice(0, 70) : '', status: 'running', summary: '', durationMs: 0 }); persist(); }
        const tl = act.querySelector('.ai-timeline');
        const el = document.createElement('div');
        el.className = 'ai-step running'; el.dataset.tool = ev.tool;
        el.innerHTML = `<span class="dot"><span class="ai-spin"></span></span><div class="ai-step-body">
          <div class="ai-step-label">${icon(ev.icon || 'sparkles', 15)}<span>${esc(ev.label)}${argHint ? `: “${esc(String(argHint).slice(0, 70))}”` : ''}</span></div>
          <div class="ai-step-source">${icon('map-pin', 12)} ${esc(ev.source || 'CRM')}</div>
          <div class="ai-step-summary"></div></div><span class="ai-step-time"></span>`;
        tl.appendChild(el); scrollDown();
        return el;
      },
      stepEnd(ev, el, doneCount, replay) { if (!replay) showAct();
        if (!replay) {
          const rec = [...turn.steps].reverse().find(x => x.tool === ev.tool && x.status === 'running');
          if (rec) { rec.status = ev.ok ? 'ok' : 'err'; rec.summary = ev.summary || ''; rec.durationMs = ev.durationMs || 0; }
          persist();
        }
        el = el || act.querySelector(`.ai-step.running[data-tool="${ev.tool}"]`);
        if (el) {
          el.className = 'ai-step ' + (ev.ok ? 'ok' : 'err');
          el.querySelector('.dot').innerHTML = icon(ev.ok ? 'check' : 'x', 11);
          el.querySelector('.ai-step-summary').textContent = ev.summary || '';
          el.querySelector('.ai-step-time').textContent = ev.durationMs ? (ev.durationMs / 1000).toFixed(1) + 's' : '';
        }
        if (turn.plan.length) this.planProgress(Math.min(doneCount || 0, turn.plan.length));
        scrollDown();
      },
      confirm(ev, onDecide) {
        this.hidePending(); showAct();
        const actions = ev.actions?.length ? ev.actions : [{ description: ev.description, icon: ev.icon, danger: ev.danger }];
        const div = document.createElement('div');
        div.className = 'ai-confirm docked' + (ev.danger ? ' danger' : '');
        div.innerHTML = `<h4>${icon(ev.danger ? 'triangle-alert' : (ev.icon || 'pen-line'), 18)} Tasdiqlaysizmi?${actions.length > 1 ? ` (${actions.length} ta amal)` : ''}</h4>
          ${actions.map(a => `<p class="ai-confirm-item">${icon(a.icon || 'pen-line', 14)} ${esc(a.description)}</p>`).join('')}
          <div class="ai-confirm-btns"><button class="ai-btn ${ev.danger ? 'ai-btn-danger' : 'ai-btn-primary'}" data-yes>${icon('check', 15)} Tasdiqlash</button>
          <button class="ai-btn" data-no>Bekor qilish</button></div>`;
        const dock = document.getElementById('aiConfirmDock'); (dock || wrap.querySelector('.ai-answer')).appendChild(div); div.scrollIntoView({block:'nearest'});
        const decide = ok => {
          confirmResolve = null; div.remove();
          div.querySelectorAll('button').forEach(b => b.disabled = true);
          turn.confirmations.push({ descriptions: actions.map(a => a.description), decision: ok ? 'tasdiqlandi' : 'bekor qilindi' });
          persist(); onDecide(ok);
        };
        confirmResolve = decide; // Stop bosilsa tasdiq kartasi ham bekor bo'lib yopiladi
        div.querySelector('[data-yes]').onclick = () => decide(true);
        div.querySelector('[data-no]').onclick = () => decide(false);
      },
      answer(html, rawText) {
        clearLoading(); // birinchi javob matni kelishi bilan nuqtalar/Thinking yo'qoladi
        if (rawText !== undefined) { turn.answer = rawText; persist(); }
        const a = wrap.querySelector('.ai-answer');
        let textEl = a.querySelector(':scope > .ai-answer-text');
        if (!textEl) { textEl = document.createElement('div'); textEl.className = 'ai-answer-text'; const gal0=a.querySelector(':scope > .ai-gallery.factual'); if (gal0) gal0.after(textEl); else a.prepend(textEl); }
        textEl.innerHTML = html; bindZoom(a); bindCode(a); bindCites(a); scrollDown();
      },
      sources(list, replay) {
        if (!list?.length) return;
        if (!replay) {
          for (const src of list) {
            if (turn.sources.some(x => x.url === src.url)) continue;
            const n = src.n > 0 ? src.n : (Math.max(0, ...turn.sources.map(x => x.n || 0)) + 1);
            turn.sources.push({ ...src, n });
          }
          turn.sources.sort((a, b) => a.n - b.n);
          persist();
        }
        const a = wrap.querySelector('.ai-answer');
        let el = a.querySelector(':scope > .ai-sources');
        const html = sourcesCardHtml(turn.sources, !!turn.sourcesOpen);
        if (el) el.outerHTML = html; else a.insertAdjacentHTML('beforeend', html);
        bindSources(a, open => { turn.sourcesOpen = open; persist(); });
        bindCites(a); scrollDown();
      },
      chart(rawChart, replay) {
        this.hidePending();
        const chart = normalizeChartFE(rawChart);
        if (!chart) return;
        if (!replay) { turn.charts.push(chart); persist(); }
        const a = wrap.querySelector('.ai-answer');
        a.insertAdjacentHTML('beforeend', chartCardHtml(chart));
        bindCharts(a); scrollDown();
      },
      images(imgs, replay, factual) {
        this.hidePending();
        if (!replay) { turn.images.push(...imgs); persist(); }
        const a = wrap.querySelector('.ai-answer');
        const isFactual = factual || imgs.some(im => im.factual);
        let gal = a.querySelector(isFactual ? '.ai-gallery.factual' : '.ai-gallery:not(.factual)');
        if (!gal) { gal = document.createElement('div'); gal.className = 'ai-gallery' + (isFactual ? ' factual' : ''); if (isFactual) a.prepend(gal); else a.appendChild(gal); }
        gal.insertAdjacentHTML('beforeend', imgs.map(im => `
          <figure class="ai-img-card">
            <img src="${esc(im.thumb || im.url)}" alt="${esc(im.title || 'Rasm')}" loading="lazy" referrerpolicy="no-referrer" data-zoom="${esc(im.url)}" data-fallback="${esc(im.url)}" onerror="if(this.dataset.fb){this.closest('.ai-img-card')?.remove()}else{this.dataset.fb=1;if(this.src!==this.dataset.fallback)this.src=this.dataset.fallback;else this.closest('.ai-img-card')?.remove()}">
            <figcaption><span class="ai-img-title">${esc(im.title || '')}</span>
            <span class="ai-img-meta">${esc([im.attribution, im.source].filter(Boolean).join(' · '))}</span>
            <span class="ai-img-btns"><button type="button" class="ai-img-btn" data-zoom-btn="${esc(im.url)}" aria-label="Kattalashtirish">${icon('expand', 14)}</button>
            <a class="ai-img-btn" href="${esc(im.url)}" download target="_blank" rel="noopener" aria-label="Yuklab olish">${icon('download', 14)}</a>
            ${im.factual ? (im.page ? `<a class="ai-img-btn ai-img-save" href="${esc(im.page)}" target="_blank" rel="noopener">${icon('globe', 13)} Manba</a>` : '') : (im.stored === 'cloudflare-r2' ? `<span class="ai-img-saved">${icon('check', 13)} Saqlangan</span>` : `<button type="button" class="ai-img-btn ai-img-save" data-save-url="${esc(im.url)}" data-save-title="${esc(im.title || 'rasm')}">${icon('download', 13)} Saqlash</button>`)}</span></figcaption>
          </figure>`).join(''));
        bindZoom(gal);
        gal.querySelectorAll('[data-save-url]').forEach(btn => {
          btn.onclick = async () => {
            btn.disabled = true; btn.textContent = 'Saqlanyapman...';
            try {
              const res = await fetch(apiBase() + '/api/ai/save-image', {
                method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
                body: JSON.stringify({ url: btn.dataset.saveUrl, title: btn.dataset.saveTitle })
              });
              const d = await res.json();
              if (!d.success) throw new Error(d.message || 'Saqlab bo\'lmadi');
              const rec = turn.images.find(x => x.url === btn.dataset.saveUrl);
              if (rec) { rec.url = d.url; rec.thumb = d.url; rec.stored = 'cloudflare-r2'; persist(); }
              btn.outerHTML = `<span class="ai-img-saved">${icon('check', 13)} Saqlandi</span>`;
            } catch (e) { btn.disabled = false; btn.textContent = 'Qayta urinish'; btn.title = e.message; }
          };
        });
        scrollDown();
      },
      appendToAnswer(el) { wrap.querySelector('.ai-answer').appendChild(el); },
      summary() {
        const done = turn.steps.filter(x => x.status === 'ok' && x.tool !== '_note');
        const failed = turn.steps.filter(x => x.status === 'err');
        const remainingPlan = turn.plan.slice(Math.min(done.length + failed.length, turn.plan.length));
        const boxEl = wrap.querySelector('.ai-summary');
        boxEl.hidden = false;
        boxEl.innerHTML = `
          ${turn.error ? `<p class="ai-err-line">${icon('triangle-alert', 16)}${esc(turn.error)}</p>` : ''}
          ${done.length ? `<div class="ai-sum-block"><strong>Bajarildi:</strong><ul>${done.map(x => `<li>${esc(x.summary || x.label)}</li>`).join('')}</ul></div>` : ''}
          ${(failed.length || remainingPlan.length) ? `<div class="ai-sum-block"><strong>Bajarilmadi:</strong><ul>${failed.map(x => `<li>${esc(x.summary || x.label)}</li>`).join('')}${remainingPlan.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
          ${turn.userText ? `<button type="button" class="ai-btn ai-btn-primary ai-continue">${icon('play', 15)} Davom ettirish</button>` : ''}`;
        const btn = boxEl.querySelector('.ai-continue');
        if (btn) btn.onclick = () => { if (api.onContinue) api.onContinue(turn); };
        scrollDown();
      },
      finish(errorMsg, opts) {
        stopElapsed();
        clearLoading();
        if (turn.answer) this.answer(md(turn.answer, true));
        if (turn.sources?.length) this.sources(turn.sources, true);
        const pendEl = wrap.querySelector('.ai-pending'); if (pendEl) pendEl.remove(); // tugagan/tiklangan turnda indikator umuman qolmaydi
        if (!turn.steps.length && !turn.plan.length && !errorMsg) act.hidden = true;
        // Tugallanmagan qadamlar "to'xtadi" bo'lib qoladi, yo'qolmaydi
        turn.steps.forEach(x => { if (x.status === 'running') { x.status = 'err'; x.summary = x.summary || 'To\'xtab qoldi'; } });
        // Tiklangan turnda vaqt qayta 0.0 bo'lmaydi: saqlangan elapsed yoki qadamlar yig'indisi
        if (!opts?.restore) turn.elapsedMs = Date.now() - started;
        else if (!turn.elapsedMs) turn.elapsedMs = (turn.steps||[]).reduce((a,x)=>a+(x.durationMs||0),0);
        const secs = ((turn.elapsedMs || 0) / 1000).toFixed(1);
        if (errorMsg) {
          turn.error = errorMsg; turn.interrupted = true;
          act.querySelector('.ai-act-title').textContent = errorMsg === 'To\'xtatildi' ? 'To\'xtatildi — bajarilganlar saqlandi' : 'To\'xtadi — bajarilganlar saqlandi';
          this.summary();
        } else {
          turn.interrupted = false;
          act.querySelector('.ai-act-title').textContent = `Bajarildi · ${secs} soniya`;
          if (turn.plan.length) this.planProgress(turn.plan.length);
        }
        // Ish tugagach qadamlar yopiq turadi — chevron (v) bosilsa ochilib ko'riladi.
        // Tiklashda saqlangan holat hurmat qilinadi (default: yopiq).
        if (turn.steps.length || turn.plan.length) {
          if (opts?.restore) setCollapsed(turn.collapsed !== false, false);
          else setCollapsed(true, true);
        }
        persist();
      }
    };
    return api;
  }

  // Saqlangan turnni qayta chizish (sahifa yangilanganda ham reja/qadamlar/natija tiklanadi)
  function restoreTurn(turn, onContinue) {
    if (!turn.steps?.length && !turn.plan?.length && !turn.images?.length && !turn.charts?.length && !turn.sources?.length && !turn.confirmations?.length && !turn.interrupted) {
      if (turn.answer) addBubble('assistant', turn.answer);
      return null;
    }
    const activity = newActivity(turn);
    activity.onContinue = onContinue;
    if (turn.plan?.length) activity.plan(turn.plan, true);
    let done = 0;
    for (const st of (turn.steps || [])) {
      if (st.tool === '_note') { activity.note(st.label, true); continue; }
      const el = activity.stepStart({ tool: st.tool, icon: st.icon, label: st.label, source: st.source, args: st.argHint ? { query: st.argHint } : {} }, true);
      if (st.status === 'ok') done++;
      activity.stepEnd({ tool: st.tool, ok: st.status === 'ok', summary: st.summary, durationMs: st.durationMs }, el, done, true);
    }
    if (turn.images?.length) activity.images(turn.images, true);
    if (turn.answer) activity.answer(md(turn.answer, true));
    if (turn.sources?.length) activity.sources(turn.sources, true);
    if (turn.charts?.length) turn.charts.forEach(c => activity.chart(c, true));
    for (const c of (turn.confirmations || [])) {
      const div = document.createElement('div');
      div.className = 'ai-confirm done';
      div.innerHTML = `<h4>${icon(c.decision === 'tasdiqlandi' ? 'check' : 'x', 16)} ${esc(t82(c.decision))}</h4>${(c.descriptions || []).map(d => `<p class="ai-confirm-item">${esc(d)}</p>`).join('')}`;
      activity.appendToAnswer(div);
    }
    activity.finish(turn.interrupted ? (turn.error || 'To\'xtab qolgan') : null, { restore: true });
    return activity;
  }

  async function streamRequest(path, body, activity, state) {
    if (stopRequested) { const e = new Error('To\'xtatildi'); e.name = 'AbortError'; throw e; }
    /* b200: "Failed to fetch"da qotib qolmaslik — LB ishlamasa Render,
       keyin Abasthan orqali qayta uriniladi; javob kelmay qolsa timeout
       uzadi (backend heartbeat yuboradi, 45s jimlik = uzilgan ulanish).
       Qayta urinish faqat /chat uchun va hech qanday ma'lumot kelmagan
       bo'lsa: tasdiqlangan yozish amali ikki marta bajarilmaydi. */
    const bases = [...new Set([apiBase(), 'https://cludecustomerbackend.onrender.com', 'https://ravioli-unruly-butterfly.abasthan.app'])];
    const canRetry = path === '/api/ai/chat';
    let lastErr = null;
    for (let attempt = 0; attempt < bases.length; attempt++) {
      abortCtl = new AbortController();
      const ctl = abortCtl;
      let timedOut = false, sawData = false, timer = 0;
      const arm = (ms) => { clearTimeout(timer); timer = setTimeout(() => { timedOut = true; try { ctl.abort(); } catch (e) {} }, ms); };
      arm(75000); /* Render uyg'onishi uchun birinchi javobga ko'proq vaqt */
      try {
        const res = await fetch(bases[attempt] + path, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
          body: JSON.stringify(body),
          signal: ctl.signal
        });
        if (!res.ok || !res.body) {
          let msg = 'Server xatosi (' + res.status + ')';
          try { msg = (await res.json()).message || msg; } catch (e) {}
          const err = new Error(localizeAiMsg(msg));
          err.status = res.status;
          throw err;
        }
        const reader = res.body.getReader(); const dec = new TextDecoder();
        let buf = '', answerText = state.answerText || '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          arm(45000);
          if (value && value.length) sawData = true;
          buf += dec.decode(value, { stream: true });
          let idx;
          while ((idx = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, idx).trim(); buf = buf.slice(idx + 1);
            if (!line) continue;
            let ev; try { ev = JSON.parse(line); } catch (e) { continue; }
            if (ev.type === 'thinking') activity.thinking(ev.label);
            else if (ev.type === 'wait') activity.wait(ev.seconds);
            else if (ev.type === 'model_fallback') activity.note(ev.message || ('Model almashdi: ' + ev.to));
            else if (ev.type === 'plan') activity.plan(ev.steps);
            else if (ev.type === 'tool_progress') activity.stepProgress(ev);
            else if (ev.type === 'tool_start') state.running = activity.stepStart(ev);
            else if (ev.type === 'tool_end') { state.doneCount++; activity.stepEnd(ev, state.running, state.doneCount); state.running = null; }
            else if (ev.type === 'images') activity.images(ev.images || [], false, ev.factual);
            else if (ev.type === 'chart') activity.chart(ev.chart);
            else if (ev.type === 'sources') activity.sources(ev.sources || []);
            else if (ev.type === 'text') { answerText += ev.delta; if (window.__lunaAvatarTalk) window.__lunaAvatarTalk(); activity.answer(md(answerText), answerText); }
            else if (ev.type === 'confirm_request') { state.confirm = ev; messages = ev.messages || messages; }
            else if (ev.type === 'done') { messages = ev.messages || messages; state.executed = ev.executed || state.executed; }
            else if (ev.type === 'error') { const err = new Error(ev.message); err.executed = ev.executed || []; err.canContinue = ev.canContinue; err.fromServer = true; throw err; }
          }
        }
        state.answerText = answerText;
        return state;
      } catch (e) {
        if (stopRequested) { const err = new Error('To\'xtatildi'); err.name = 'AbortError'; throw err; }
        const network = /Failed to fetch|NetworkError|Load failed/i.test(e.message || '');
        if (timedOut) lastErr = new Error(localizeAiMsg("Serverga ulanib bo'lmadi. Internetni tekshirib qayta urining."));
        else if (network) lastErr = new Error(localizeAiMsg("Serverga ulanib bo'lmadi. Internetni tekshirib qayta urining."));
        else lastErr = e;
        const retryable = canRetry && !sawData && !e.fromServer && (network || timedOut || (e.status >= 500));
        if (retryable && attempt < bases.length - 1) {
          activity.thinking('Serverga qayta ulanyapman...');
          await new Promise(r => setTimeout(r, 800));
          continue;
        }
        throw lastErr;
      } finally { clearTimeout(timer); }
    }
    throw lastErr || new Error(localizeAiMsg("Serverga ulanib bo'lmadi. Internetni tekshirib qayta urining."));
  }

  async function send(text, displayText) {
    text = String(text || '').trim();
    const img = attached;
    const pasted = pastedFiles.slice();
    if ((!text && !img && !pasted.length) || busy) return;
    if (!configured) { openSettings(); return; }
    busy = true; setSendState(true);
    // Yuklanish tugashini kutamiz — fayl R2'ga chiqib, havola bilan ketadi
    if (pasted.some(a => a.state === 'uploading')) await Promise.allSettled(pasted.map(a => a.upload));
    attached = null; pastedFiles = []; renderAttach();
    const userText = text; // foydalanuvchi yozgani — pufakda ham, tarixda ham, modelga ham aynan shu ketadi
    if (!text) text = pasted.length ? "Shu kod ishlamayapti — sababini topib, tuzatilgan variantini ber." : 'Bu rasmda nima bor? Tasvirlab ber.';
    busy = true; stopRequested = false; setSendState(true);
    const shownText = displayText || userText;
    const bub = addBubble('user', '');
    bub.insertAdjacentHTML('beforeend', userTextHtml(shownText));
    pasted.forEach(a => bub.insertAdjacentHTML('beforeend', pasteChipHtml(a, false)));
    bindPasteChips(bub);
    if (img?.isImage) bub.insertAdjacentHTML('afterbegin', `<img class="ai-md-img" src="${img.preview}" alt="Yuborilgan rasm">`);
    if (img && !img.isImage) bub.insertAdjacentHTML('beforeend', `<a class="ai-file-chip" href="${esc(img.url || '#')}" target="_blank" rel="noopener">${icon('file', 15)} ${esc(img.name || 'Fayl')}</a>`);
    const attachments = [
      ...pasted.map(a => ({ name: a.name, fileName: a.fileName, url: a.url || '', mime: a.mime, isImage: false, pasted: true, lang: a.lang, lines: a.lines, size: a.size, content: a.content, truncated: !!a.truncated, state: a.url ? 'uploaded' : 'error' })),
      ...(img ? [{ name: img.name || 'rasm', url: img.url || '', mime: img.mime, isImage: !!img.isImage }] : [])
    ];
    display.push({ role: 'user', text: shownText, attachments });
    let content = text;
    pasted.forEach(a => {
      content += `\n\n[Qo'yilgan fayl: ${a.fileName} · ${a.lines} qator${a.url ? ' · ' + a.url : ''}]\n\`\`\`${a.lang}:${a.fileName}\n${a.content}\n\`\`\`${a.truncated ? '\n[Izoh: fayl 200KB dan oshgani uchun qisqartirilgan]' : ''}`;
    });
    if (img?.url) content += `\n[Biriktirilgan fayl: ${img.name || 'fayl'}](${img.url})`;
    if (img?.textExcerpt) content += `\nFayl mazmuni (boshi):\n${img.textExcerpt}`;
    messages.push(img?.isImage ? { role: 'user', content, images: [{ mime: img.mime, data: img.data }] } : { role: 'user', content });
    const turn = { role: 'assistant', plan: [], steps: [], answer: '', error: '', images: [], charts: [], confirmations: [], interrupted: false, userText: text };
    display.push(turn); persist();
    const activity = newActivity(turn);
    activity.onContinue = continueTurn;
    const simpleChat = /^(salom|assalom|assalomu alaykum|hello|hi|hey|rahmat|tashakkur|yaxshimisiz|qandaysiz|sen kimsan|kimsan|isming nima|nima qila olasan)[\s!?.]*$/i.test(text.trim());
    activity.startPending(simpleChat, /hokim|kim|qachon|qayer|qancha|rahbar|prezident|vazir|yangilik|narx|who|when|where|кто|когда|где/i.test(text)); // darhol Thinking... / yozish nuqtalari
    const state = { doneCount: 0, answerText: '', confirm: null, running: null, executed: [] };
    if (window.__lunaPrepareAnswer) window.__lunaPrepareAnswer(text);
    let errorMsg = null;
    try {
      if (/poof|poff/i.test(text) && /\b\d{1,2}[:.\s]\d{2}\b/.test(text) && !currentChatId) { clearTimeout(syncTimer); syncTimer = null; await syncChat(); }
      const identityQ = !img && !pasted.length && /^(sen\s+kimsan|kimsan|kimman\s+deding|isming\s+nima|who\s+are\s+you|what\s+is\s+your\s+name|кто\s+ты|как\s+тебя\s+зовут)[\s!?.]*$/i.test(text.trim());
      if (identityQ) {
        /* b200: identity javobi tizimning o'zidan — server/model kutilmaydi,
           "Failed to fetch" ham, qotish ham bo'lmaydi; anime rejimida
           1-sal-om videosi o'z ovozi bilan o'ynaydi (__lunaSpeak orqali). */
        state.answerText = uiLang82() === 'ru' ? 'Я Луна, помощница CludeCRM.' : uiLang82() === 'en' ? 'I am Luna, the CludeCRM assistant.' : 'Men Luna, CludeCRM yordamchiman.';
        activity.answer(md(state.answerText), state.answerText);
        messages.push({ role: 'assistant', content: state.answerText });
      } else {
      await streamRequest('/api/ai/chat', { messages, lang: uiLang82(), chatId: currentChatId }, activity, state);
      while (state.confirm) {
        const ev = state.confirm; state.confirm = null;
        const approved = await new Promise(rs => activity.confirm(ev, rs));
        if (stopRequested) { const e = new Error('To\'xtatildi'); e.name = 'AbortError'; throw e; }
        activity.thinking(approved ? 'Bajarayapman...' : 'Bekor qilindi, davom etyapman...');
        await streamRequest('/api/ai/confirm', { token: ev.token, approved, toolCallId: ev.toolCallId, messages, lang: uiLang82(), chatId: currentChatId }, activity, state);
      }
      }
    } catch (e) {
      // Xato/Stop bo'lsa ham bajarilgan qadamlar va qisman javob joyida qoladi + xulosa chiqadi
      errorMsg = (stopRequested || e.name === 'AbortError') ? 'To\'xtatildi' : e.message;
      if (e.executed?.length && !turn.steps.length) {
        e.executed.forEach(x => turn.steps.push({ tool: x.tool, icon: 'check', label: x.label, source: 'CRM', status: x.ok ? 'ok' : 'err', summary: x.summary, durationMs: 0 }));
      }
    } finally {
      activity.finish(errorMsg); persist();
      busy = false; abortCtl = null; confirmResolve = null; setSendState(false);
      // Ovoz idle holatidan KEYIN boshlanadi — aks holda idle talking videoni to'xtatadi
      if (!errorMsg && state.answerText && window.__lunaSpeak) window.__lunaSpeak(state.answerText, text);
      else if (errorMsg && document.body.classList.contains('luna-anime-mode') &&
               window.matchMedia('(max-width:1024px),(hover:none) and (pointer:coarse) and (max-width:1366px)').matches) {
        // Telefonda chat yashirin: xato jim qolmasin — ko'rinadi va o'qiladi
        if (window.__lunaNotice) window.__lunaNotice(errorMsg, 12000);
        if (window.__lunaPrepareAnswer) window.__lunaPrepareAnswer('');
        if (window.__lunaSpeak) window.__lunaSpeak(errorMsg);
      }
      $('aiInput').focus();
    }
  }

  // To'xtagan vazifani davom ettirish: bajarilganlar ro'yxati bilan, takrorlamasdan
  function continueTurn(turn) {
    if (busy) return;
    const done = (turn.steps || []).filter(x => x.status === 'ok' && x.tool !== '_note').map(x => x.summary || x.label);
    const text = `Davom ettir. Asl vazifa: ${turn.userText}\nAllaqachon bajarildi (QAYTA bajarmaslik): ${done.length ? done.join('; ') : 'hech narsa'}\nFaqat qolgan ishni tugat.`;
    send(text, 'Davom ettirish');
  }


  // ── Uzun paste -> haqiqiy fayl (ChatGPT uslubi): chip + Cloudflare R2 upload ──
  const PASTE_MAX_CHARS = 200000; // saqlash/yuborish cap (~200KB), oshsa qisqartiriladi
  const isLongPaste = t => { const x = String(t || ''); return x.length > 3000 || x.split('\n').length > 40; };
  const fmtSize = n => n < 1024 ? n + ' B' : n < 1048576 ? (Math.round(n / 102.4) / 10) + ' KB' : (Math.round(n / 104857.6) / 10) + ' MB';
  function detectPaste(text) {
    const t = String(text || '');
    const lines = t.split('\n').length;
    const size = new Blob([t]).size;
    let name = '', lang = 'txt', mime = 'text/plain';
    const head = t.slice(0, 600);
    const fileHint = head.match(/(?:\/\/|#|<!--|\/\*)\s*(?:src\/)?([A-Za-z0-9_.-]+\.(jsx|tsx|js|ts|css|html|json|py|sql|md))\b/) || head.match(/\b(src\/[A-Za-z0-9_\/.-]+\.(jsx|tsx|js|ts|css|html))\b/);
    const hasJsx = /<[A-Za-z][\w.-]*(\s[^>]*)?>/.test(t) && /(import|export|function|const|return)/.test(t);
    if (fileHint) { name = fileHint[1].split('/').pop(); lang = fileHint[2]; }
    else if (/^\s*<!doctype html/i.test(t) || /<html[\s>]/i.test(head)) { name = 'index.html'; lang = 'html'; }
    else if (/(export\s+default\s+(function\s+)?App\b|function\s+App\s*\(|const\s+App\s*=)/.test(t) && (hasJsx || /from\s+['"]react['"]/.test(t))) { name = 'App.jsx'; lang = 'jsx'; }
    else if (/from\s+['"]react['"]/.test(t) || hasJsx) { const m = t.match(/export\s+default\s+(?:function\s+)?([A-Z][A-Za-z0-9_]*)/); name = (m ? m[1] : 'komponent') + '.jsx'; lang = 'jsx'; }
    else if (/^\s*[{[]/.test(t) && /"\w+"\s*:/.test(head)) { name = 'data.json'; lang = 'json'; }
    else if (/(^|\n)\s*[.#]?[A-Za-z][\w-]*\s*\{[^}]*:[^}]*\}/.test(t) && !/(function|const|import|export)\s/.test(head)) { name = 'style.css'; lang = 'css'; }
    else if (/(^|\n)\s*(def\s+\w+\(|import\s+\w+|from\s+\w+\s+import)/.test(t)) { name = 'main.py'; lang = 'py'; }
    else if (/(^|\n)\s*(const|let|var|function|import|export|class)\s/.test(t)) { name = 'kod.js'; lang = 'js'; }
    const MIME = { jsx: 'text/jsx', tsx: 'text/tsx', js: 'text/javascript', ts: 'text/typescript', css: 'text/css', html: 'text/html', json: 'application/json', py: 'text/x-python', sql: 'application/sql', md: 'text/markdown', txt: 'text/plain' };
    mime = MIME[lang] || 'text/plain';
    if (!name) name = "Qo'yilgan kod · " + lines + ' qator';
    const fileName = /\.[a-z0-9]+$/i.test(name) ? name : 'qoyilgan-kod.txt';
    return { name, fileName, lang, mime, lines, size };
  }
  const b64Utf8 = str => { const bytes = new TextEncoder().encode(str); let bin = ''; for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(bin); };
  function addPastedFile(text) {
    let content = String(text || '');
    const truncated = content.length > PASTE_MAX_CHARS;
    if (truncated) content = content.slice(0, PASTE_MAX_CHARS);
    const meta = detectPaste(content);
    const rec = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), ...meta, content, truncated, state: 'uploading', url: '', open: false };
    pastedFiles.push(rec);
    renderAttach();
    rec.upload = (async () => {
      rec.url = await uploadToCloud(rec.fileName, rec.mime, b64Utf8(rec.content));
      rec.state = rec.url ? 'uploaded' : 'error';
      renderAttach();
      return rec.url;
    })();
    return rec;
  }
  const userTextHtml = t => String(t || '').trim() ? `<div class="ai-user-text">${esc(t).replace(/\n/g, '<br>')}</div>` : '';
  function pasteChipHtml(a, removable) {
    const state = a.state === 'uploading' ? '<span class="ai-paste-state"><span class="ai-spin"></span> Yuklanyapman...</span>'
      : a.state === 'error' ? '<span class="ai-paste-state err">Yuklanmadi — matn sifatida yuboriladi</span>'
      : ''; // yuklangach yozuv yo'q — faqat yuklanish paytida spinner
    const dl = a.url ? `<a class="ai-paste-btn" href="${esc(a.url)}" target="_blank" rel="noopener" download="${esc(a.fileName || a.name)}" title="Yuklab olish">${icon('download', 14)}</a>` : '';
    return `<span class="ai-paste-chip" data-paste-id="${esc(a.id || '')}">
      <button type="button" class="ai-paste-main" data-paste-toggle title="Ko'rish">${icon('file', 17)}<span class="ai-paste-info"><strong>${esc(a.name)}</strong><small>${a.lines} qator · ${fmtSize(a.size || new Blob([a.content || '']).size)}${a.truncated ? ' · qisqartirilgan' : ''}</small>${state}</span>${icon('chevron-down', 15)}</button>
      ${dl}${removable ? `<button type="button" class="ai-paste-btn danger" data-paste-remove aria-label="Olib tashlash">${icon('x', 14)}</button>` : ''}
      <pre class="ai-paste-preview" ${a.open ? '' : 'hidden'}>${esc(a.content || '')}</pre></span>`;
  }
  function bindPasteChips(root) {
    root.querySelectorAll('[data-paste-toggle]').forEach(btn => btn.onclick = () => {
      const chip = btn.closest('.ai-paste-chip'); const pre = chip.querySelector('.ai-paste-preview');
      if (pre) pre.hidden = !pre.hidden;
      const rec = pastedFiles.find(x => x.id === chip.dataset.pasteId); if (rec) rec.open = pre ? !pre.hidden : false;
    });
    root.querySelectorAll('[data-paste-remove]').forEach(btn => btn.onclick = () => {
      const id = btn.closest('.ai-paste-chip').dataset.pasteId;
      pastedFiles = pastedFiles.filter(x => x.id !== id); renderAttach();
    });
  }

  window.__lunaPaste = { isLongPaste, detectPaste, fmtSize, userTextHtml, pasteChipHtml };
  function renderAttach() {
    const row = $('aiAttachRow'); if (!row) return;
    const one = attached ? (attached.isImage
      ? `<span class="ai-attach-chip"><img src="${attached.preview}" alt=""><button type="button" id="aiAttachRemove" aria-label="Olib tashlash">${icon('x', 13)}</button></span>`
      : `<span class="ai-attach-chip ai-attach-file">${icon('file', 16)} ${esc(attached.name || 'Fayl')}<button type="button" id="aiAttachRemove" aria-label="Olib tashlash">${icon('x', 13)}</button></span>`) : '';
    row.innerHTML = pastedFiles.map(a => pasteChipHtml(a, true)).join('') + one;
    const rm = $('aiAttachRemove'); if (rm) rm.onclick = () => { attached = null; renderAttach(); };
    bindPasteChips(row);
  }
  async function uploadToCloud(name, mime, base64) {
    try {
      const res = await fetch(apiBase() + '/api/ai/upload', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
        body: JSON.stringify({ name, mime, data: base64 })
      });
      const d = await res.json();
      return d.success ? d.url : '';
    } catch (e) { return ''; }
  }
  const readAsDataUrl = file => new Promise(rs => { const r = new FileReader(); r.onload = () => rs(r.result); r.readAsDataURL(file); });
  async function attachFile(file) {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { alert('Fayl juda katta (maks 8 MB)'); return; }
    if (file.type.startsWith('image/')) {
      const bmp = await createImageBitmap(file).catch(() => null);
      const cv = document.createElement('canvas');
      const scale = bmp ? Math.min(1, 1280 / Math.max(bmp.width, bmp.height)) : 1;
      cv.width = bmp ? Math.round(bmp.width * scale) : 0; cv.height = bmp ? Math.round(bmp.height * scale) : 0;
      if (bmp) cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      const dataUrl = bmp ? cv.toDataURL('image/jpeg', 0.85) : await readAsDataUrl(file);
      const data = String(dataUrl).split(',')[1] || '';
      attached = { mime: 'image/jpeg', data, preview: dataUrl, name: file.name, isImage: true, url: '' };
      renderAttach(); $('aiInput').focus();
      attached.url = await uploadToCloud(file.name.replace(/\.[^.]+$/, '') + '.jpg', 'image/jpeg', data);
      return;
    }
    const allowed = ['application/pdf', 'text/plain', 'text/csv', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
    if (!allowed.includes(file.type)) { alert('Bu fayl turi qo\'llanmaydi (rasm, PDF, TXT, CSV, DOC, XLS)'); return; }
    const dataUrl = await readAsDataUrl(file);
    const data = String(dataUrl).split(',')[1] || '';
    let textExcerpt = '';
    if (file.type === 'text/plain' || file.type === 'text/csv') textExcerpt = (await file.text().catch(() => '')).slice(0, 4000);
    attached = { mime: file.type, data: '', preview: '', name: file.name, isImage: false, url: '', textExcerpt };
    renderAttach(); $('aiInput').focus();
    attached.url = await uploadToCloud(file.name, file.type, data);
    renderAttach();
  }

  // Sozlamalar

  const MODEL_DEFAULTS = { gemini: 'gemini-4-hydrogen', groq: 'openai/gpt-oss-120b', openai: 'gpt-6-luna', anthropic: 'claude-haiku-5-5', minimax: 'MiniMax-M3.1-Flash' };
  // Tanlanadigan modellar (2026-12 tekshirilgan; Groq'da Llama endi faqat enterprise)
  const CURATED_MODELS = {
    groq: [
      { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B (bepul, tavsiya)' },
      { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B (bepul, tez)' },
      { id: 'qwen/qwen3.8-27b', label: 'Qwen3.8 27B (bepul)' },
      { id: 'openai/gpt-oss-safeguard-20b', label: 'GPT-OSS Safeguard 20B (bepul)' }
    ],
    gemini: [
      { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (bepul, tavsiya)' },
      { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (pullik, kuchli)' },
      { id: 'gemini-4-neon', label: 'Gemini 4 Neon (pullik)' },
      { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (bepul)' },
      { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (bepul, tez)' }
    ],
    openai: [
      { id: 'gpt-6-luna', label: 'GPT-6 Luna (pullik, arzon, tavsiya)' },
      { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra (pullik)' },
      { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol (pullik, kuchli)' },
      { id: 'gpt-6.3-astra', label: 'GPT-6.3 Astra (pullik, eng kuchli)' }
    ],
    anthropic: [
      { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (pullik, arzon, tavsiya)' },
      { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (pullik)' },
      { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 (pullik, kuchli)' },
      { id: 'claude-fable-5-2', label: 'Claude Fable 5.2 (pullik, eng kuchli)' }
    ],
    minimax: [
      { id: 'MiniMax-M3.1-Flash', label: 'MiniMax M3.1 Flash (pullik, arzon, tavsiya)' },
      { id: 'MiniMax-M3', label: 'MiniMax M3 (pullik, kuchli)' }
    ]
  };
  const liveModels = {}; // provider -> [{id,label}]
  function modelDefault(provider) { return (defaults && defaults[provider]) || MODEL_DEFAULTS[provider] || ''; }
  function curatedFor(provider) { return CURATED_MODELS[provider] || []; } // single source: server curated may be stale on lagging backend
  function selectedModel() {
    const sel = $('aiModel');
    if (!sel) return '';
    if (sel.value === '__custom') return $('aiModelCustom').value.trim();
    return sel.value;
  }
  function populateModels(provider, keepValue) {
    const sel = $('aiModel'); if (!sel) return;
    const list = liveModels[provider] || curatedFor(provider);
    let want = keepValue || sel.value || modelDefault(provider);
    if (provider === 'gemini' && /^gemini-(2\.|1\.)/.test(want)) want = modelDefault(provider);
    if (provider === 'openai' && /^gpt-(4|3)/.test(want)) want = modelDefault(provider);
    if (provider === 'anthropic' && /claude-(haiku|sonnet|opus)-4/.test(want)) want = 'claude-' + want.match(/claude-(haiku|sonnet|opus)-4/)[1] + '-5-5';
    sel.innerHTML = '';
    list.forEach(m => { const o = document.createElement('option'); o.value = m.id; o.textContent = m.label || m.id; sel.appendChild(o); });
    const custom = document.createElement('option'); custom.value = '__custom'; custom.textContent = L('custom'); sel.appendChild(custom);
    if (want && want !== '__custom' && ![...sel.options].some(o => o.value === want)) {
      // Saqlangan model ro'yxatda bo'lmasa ham ko'rinsin
      const o = document.createElement('option'); o.value = want; o.textContent = want.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase()); sel.insertBefore(o, custom);
    }
    sel.value = want && [...sel.options].some(o => o.value === want) ? want : modelDefault(provider);
    syncCustomVisibility();
  }
  function syncCustomVisibility() {
    const sel = $('aiModel'), custom = $('aiModelCustom');
    if (sel && custom) custom.style.display = sel.value === '__custom' ? '' : 'none';
  }
  function setModelValue(provider, value) {
    populateModels(provider, value || modelDefault(provider));
  }
  function updateModelHint() {
    const providerEl = $('aiProvider'), hintEl = $('aiModelHint');
    if (!providerEl || !hintEl) return;
    hintEl.classList.remove('warn');
    hintEl.textContent = liveModels[providerEl.value] ? L('modelHintLive', liveModels[providerEl.value].length) : L('modelHint');
  }
  async function loadSettings() {
    try {
      const res = await fetch(apiBase() + '/api/ai/settings', { headers: { Authorization: 'Bearer ' + token() } });
      const d = await res.json();
      configured = !!d.configured; defaults = {}; // local MODEL_DEFAULTS authoritative (stale backend defaults ignored)
      $('aiStatus').textContent = configured ? `${d.provider} · ${d.model}` : L('notConnected');
      savedKeys = d.providers || (configured ? { [d.provider]: { keyMasked: d.keyMasked || '', model: d.model } } : {});
      if (configured) {
        $('aiProvider').value = d.provider; setModelValue(d.provider, d.model);
        applyProviderKey(d.provider);
      } else { populateModels($('aiProvider').value); applyProviderKey($('aiProvider').value); }
      $('aiDisconnect').style.display = configured ? '' : 'none';
      updateModelHint();
    } catch (e) { $('aiStatus').textContent = L('serverFail'); }
  }
  // ── Eski chatlar paneli ──
  function renderDisplay() {
    box().innerHTML = '';
    if (!display.length) { renderEmpty(); return; }
    display.forEach(m => {
      if (m.role === 'assistant' && (m.steps || m.plan)) restoreTurn(m, continueTurn);
      else {
        const bub = addBubble(m.role, m.role === 'user' ? '' : (m.text || ''));
        if (m.role === 'user') bub.insertAdjacentHTML('beforeend', userTextHtml(m.text || ''));
        (m.attachments || []).forEach(a => {
          if (a.pasted) bub.insertAdjacentHTML('beforeend', pasteChipHtml(a, false));
          else if (a.isImage && a.url) bub.insertAdjacentHTML('afterbegin', `<img class="ai-md-img" src="${esc(a.url)}" alt="Rasm" data-zoom="${esc(a.url)}">`);
          else if (a.url) bub.insertAdjacentHTML('beforeend', `<a class="ai-file-chip" href="${esc(a.url)}" target="_blank" rel="noopener">${icon('file', 15)} ${esc(a.name || 'Fayl')}</a>`);
        });
        bindPasteChips(bub);
        bindZoom(bub);
      }
    });
    scrollDown();
  }
  function renderSkeleton() {
    box().innerHTML = '<div class="ai-skel" aria-label="Yuklanyapman">' +
      '<div class="ai-skel-row"><div class="ai-skel-av"></div><div class="ai-skel-bub"><div class="ai-skel-line w65"></div><div class="ai-skel-line w85"></div><div class="ai-skel-line w40"></div></div></div>' +
      '<div class="ai-skel-row me"><div class="ai-skel-av"></div><div class="ai-skel-bub"><div class="ai-skel-line w85"></div><div class="ai-skel-line w40"></div></div></div>' +
      '<div class="ai-skel-row"><div class="ai-skel-av"></div><div class="ai-skel-bub"><div class="ai-skel-line w85"></div><div class="ai-skel-line w65"></div></div></div></div>';
  }
  async function loadHistory(silent) {
    const list = $('aiHistoryList');
    if (!list) return;
    if (!silent) list.innerHTML = '<div class="ai-skel-hist"></div><div class="ai-skel-hist"></div><div class="ai-skel-hist"></div><div class="ai-skel-hist"></div>';
    try {
      const res = await fetch(apiBase() + '/api/ai/chats', { headers: { Authorization: 'Bearer ' + token() } });
      const d = await res.json();
      const chats = d.chats || [];
      // Jim yangilashda ro'yxat o'zgarmagan bo'lsa qayta chizilmaydi
      // (skeleton miltillashi / scroll sakrashi bo'lmasin)
      const histSig = JSON.stringify({ cur: currentChatId, chats: chats.map(c => [c.id, c.title, c.updatedAt]) });
      if (silent && histSig === lastHistorySig) return;
      lastHistorySig = histSig;
      if (!chats.length) { list.innerHTML = '<p class="ai-history-empty">Hali chatlar yo\'q</p>'; return; }
      list.innerHTML = chats.map(c => `
        <div class="ai-history-item ${c.id === currentChatId ? 'active' : ''}" data-id="${esc(c.id)}">
          <button type="button" class="ai-history-open">${icon('message-square', 15)}<span class="ai-history-title">${esc(c.title || 'Chat')}</span>
          <span class="ai-history-date">${c.updatedAt ? new Date(c.updatedAt).toLocaleDateString('uz-UZ') : ''}</span></button>
          <button type="button" class="ai-history-act" data-rename="${esc(c.id)}" aria-label="Nomini o'zgartirish">${icon('pencil', 14)}</button>
          <button type="button" class="ai-history-act danger" data-del="${esc(c.id)}" aria-label="O'chirish">${icon('trash-2', 14)}</button>
        </div>`).join('');
      list.querySelectorAll('.ai-history-open').forEach(btn => btn.onclick = () => openChat(btn.closest('.ai-history-item').dataset.id));
      list.querySelectorAll('[data-del]').forEach(btn => btn.onclick = async e => {
        e.stopPropagation();
        if (!confirm('Bu chat o\'chirilsinmi?')) return;
        const delId = btn.dataset.del;
        markDeletedLocal(delId);
        if (delId === currentChatId) { clearTimeout(syncTimer); syncTimer = null; syncPending = false; }
        await fetch(apiBase() + '/api/ai/chats/' + delId, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token() } });
        if (delId === currentChatId) newChat();
        loadHistory();
      });
      list.querySelectorAll('[data-rename]').forEach(btn => btn.onclick = async e => {
        e.stopPropagation();
        const item = btn.closest('.ai-history-item');
        const cur = item.querySelector('.ai-history-title').textContent;
        const name = prompt('Chat nomi:', cur);
        if (!name || name === cur) return;
        await fetch(apiBase() + '/api/ai/chats/' + btn.dataset.rename, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
          body: JSON.stringify({ title: name })
        });
        loadHistory();
      });
    } catch (e) { if (!silent) list.innerHTML = '<p class="ai-history-empty">Yuklab bo\'lmadi</p>'; }
  }
  async function openChat(id) {
    if (busy) return;
    if (id !== currentChatId) renderSkeleton();
    try {
      const d = await fetchJson('/api/ai/chats/' + id, { headers: { Authorization: 'Bearer ' + token() } }, 30000);
      if (!d.success || !d.chat) { if (id === currentChatId) { currentChatId = null; localStorage.removeItem('cludeLunaChatId'); } loadHistory(); return; }
      currentChatId = d.chat.id; localStorage.setItem('cludeLunaChatId', currentChatId);
      display = d.chat.display || []; messages = d.chat.messages || [];
      lastServerSig = chatSig(display, messages); lastServerUpdatedAt = d.chat.updatedAt || null;
      persist(); renderDisplay(); loadHistory();
      if (window.innerWidth <= 768) $('aiHistory').hidden = true;
    } catch (e) {}
  }
  function newChat() {
    messages = []; display = []; currentChatId = null; pastedFiles = []; attached = null; renderAttach();
    lastServerSig = null; lastServerUpdatedAt = null;
    localStorage.removeItem('cludeLunaChatId');
    try { localStorage.setItem(LS_KEY, JSON.stringify({ messages: [], display: [] })); } catch (e) {}
    renderEmpty(); loadHistory();
  }
  function openSettings() { updateModelHint(); $('aiSettingsModal').classList.add('open'); $('aiSettingsErr').textContent = ''; $('aiSettingsOk').textContent = ''; }
  function closeSettings() { $('aiSettingsModal').classList.remove('open'); }

  // ── Jonli sinxron: boshqa qurilmada yozilgan xabarlar 3 soniyada keladi ──
  // Faqat sahifa ko'rinib turganda va Luna stream qilmayotganda (busy emas),
  // lokal sinxron kutilayotganda ham emas (eski server nusxasi yangi
  // lokal javob ustiga yozib ketmasin). O'zgargan bo'lsagina qayta chiziladi.
  async function pollLunaSync() {
    if (busy || syncPending || pollInFlight || document.hidden || !token()) return;
    pollInFlight = true;
    const polledId = currentChatId;
    try {
      const jobs = [loadHistory(true)];
      if (polledId) jobs.push(fetchJson('/api/ai/chats/' + polledId, { headers: { Authorization: 'Bearer ' + token() } }, 10000).catch(() => null));
      const [, d] = await Promise.all(jobs);
      if (!polledId || !d) return;
      // Kutish paytida holat o'zgargan bo'lishi mumkin — qayta tekshiramiz
      if (busy || syncPending || currentChatId !== polledId || document.hidden) return;
      if (d.success && !d.chat) {
        // Chat boshqa qurilmada o'chirilgan
        markDeletedLocal(currentChatId); clearTimeout(syncTimer); syncTimer = null; syncPending = false;
        currentChatId = null; localStorage.removeItem('cludeLunaChatId');
        messages = []; display = []; lastServerSig = null; lastServerUpdatedAt = null;
        try { localStorage.setItem(LS_KEY, JSON.stringify({ messages: [], display: [] })); } catch (e) {}
        renderEmpty(); loadHistory(true);
        return;
      }
      if (!d.success || !d.chat) return;
      const chat = d.chat;
      if (chat.updatedAt && chat.updatedAt === lastServerUpdatedAt) return;
      const serverDisplay = chat.display || [], serverMessages = chat.messages || [];
      const sig = chatSig(serverDisplay, serverMessages);
      const localClean = cleanForSync();
      if (sig === lastServerSig || sig === chatSig(localClean.display, localClean.messages)) {
        // O'z sinxronimiz aks-sadosi yoki faqat nom o'zgargan — qayta chizmaymiz
        lastServerSig = sig; lastServerUpdatedAt = chat.updatedAt || lastServerUpdatedAt;
        return;
      }
      const b = box();
      const prevTop = b ? b.scrollTop : 0;
      const nearBottom = b ? (b.scrollHeight - b.scrollTop - b.clientHeight < 140) : true;
      display = serverDisplay; messages = serverMessages;
      lastServerSig = sig; lastServerUpdatedAt = chat.updatedAt || null;
      persist(true); // serverdan olingani qayta PUT qilinmaydi
      renderDisplay();
      if (b && !nearBottom) b.scrollTop = prevTop;
    } catch (e) { /* keyingi pollda qayta uriniladi */ }
    finally { pollInFlight = false; }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!token()) return;
    $('aiOpenSettings').innerHTML = icon('settings', 18);
    $('aiHistoryBtn').innerHTML = icon('history', 18);
    $('aiHistoryClose').innerHTML = icon('x', 16);
    $('aiHistoryBtn').onclick = () => { const h = $('aiHistory'); h.hidden = !h.hidden; if (!h.hidden) loadHistory(); };
    $('aiHistoryClose').onclick = () => { $('aiHistory').hidden = true; };
    setSendState(false);
    $('aiNewChat').insertAdjacentHTML('afterbegin', icon('plus', 15) + ' ');
    // Tez yuklanish: keshdagi chat darhol, yo'q bo'lsa skeleton; settings+chat+history parallel
    const hadCache = display.length > 0;
    if (hadCache) renderDisplay(); else renderSkeleton();
    let loadedFromServer = false;
    const chatPromise = currentChatId
      ? fetchJson('/api/ai/chats/' + currentChatId, { headers: { Authorization: 'Bearer ' + token() } }, 30000).catch(() => null)
      : Promise.resolve(null);
    const [, chatData] = await Promise.all([loadSettings(), chatPromise, loadHistory()]);
    if (currentChatId) {
      const d = chatData;
      if (d && d.success && d.chat) { display = d.chat.display || []; messages = d.chat.messages || []; loadedFromServer = true; lastServerSig = chatSig(display, messages); lastServerUpdatedAt = d.chat.updatedAt || null; }
      else if (d) { // chat o'chirilgan: kesh ham tozalanadi, qayta yuborilmaydi
        markDeletedLocal(currentChatId); currentChatId = null; localStorage.removeItem('cludeLunaChatId');
        messages = []; display = [];
        try { localStorage.setItem(LS_KEY, JSON.stringify({ messages: [], display: [] })); } catch (e) {}
      }
    }
    renderDisplay();
    if (!loadedFromServer && display.length && !currentChatId) scheduleSync();
    // Jonli sinxron polling: 3 soniyada bir, ko'rinib turganda va busy bo'lmaganda
    setInterval(pollLunaSync, 3000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pollLunaSync(); });
    const input = $('aiInput');
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (busy) return; const v = input.value; input.value = ''; input.style.height = 'auto'; send(v); }
    });
    input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 140) + 'px'; });
    $('aiSend').onclick = () => { if (busy) { stopGeneration(); return; } const v = input.value; input.value = ''; input.style.height = 'auto'; send(v); };
    $('aiAttachBtn').innerHTML = icon('paperclip', 19);
    $('aiAttachBtn').onclick = () => $('aiFile').click();
    $('aiFile').onchange = e => { attachFile(e.target.files[0]); e.target.value = ''; };
    input.addEventListener('paste', e => {
      const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/'));
      if (f) attachFile(f);
      const txt = e.clipboardData?.getData('text/plain') || '';
      if (isLongPaste(txt)) { e.preventDefault(); addPastedFile(txt); input.focus(); }
    });
    $('aiNewChat').onclick = () => { if (!busy) newChat(); };
    $('aiOpenSettings').onclick = openSettings;
    $('aiSettingsClose').onclick = closeSettings;
    $('aiSettingsModal').addEventListener('click', e => { if (e.target.id === 'aiSettingsModal') closeSettings(); });
    const setHint = () => { const h = $('aiKeyHint'); if (h) h.textContent = L('keyPrefix') + L($('aiProvider').value); };
    let lastProvider = $('aiProvider').value;
    $('aiProvider').onchange = () => {
      const prov = $('aiProvider').value;
      const prevVal = cleanKeyInput($('aiKey').value);
      if (prevVal && prevVal !== maskedFor(lastProvider)) typedKeys[lastProvider] = prevVal; else delete typedKeys[lastProvider];
      lastProvider = prov;
      const savedModel = savedKeys[prov] && savedKeys[prov].model;
      populateModels(prov, savedModel || modelDefault(prov)); setHint(); updateModelHint();
      applyProviderKey(prov);
      $('aiSettingsErr').textContent = ''; $('aiSettingsOk').textContent = '';
    };
    $('aiModel').addEventListener('change', () => { $('aiModel').classList.remove('ai-attn'); syncCustomVisibility(); });
    $('aiRefreshModels').onclick = async () => {
      const btn = $('aiRefreshModels'); btn.disabled = true; btn.textContent = L('fetching');
      $('aiSettingsErr').textContent = '';
      try {
        const provider = $('aiProvider').value;
        const d = await fetchJson('/api/ai/models', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
          body: JSON.stringify({ provider, apiKey: keyToSend(provider) })
        }, 20000);
        if (!d.success) throw new Error(localizeAiMsg(d.message) || L('error'));
        liveModels[provider] = d.models || [];
        const cur = selectedModel();
        populateModels(provider, liveModels[provider].some(m => m.id === cur) ? cur : modelDefault(provider));
        updateModelHint();
        $('aiSettingsOk').textContent = L('modelsFound', liveModels[provider].length);
      } catch (e) { $('aiSettingsErr').textContent = localizeAiMsg(e.message); }
      finally { btn.disabled = false; btn.textContent = L('refreshModels'); }
    };
    setHint(); updateModelHint();
    document.addEventListener('i18n:language-changed', () => { setHint(); updateModelHint(); populateModels($('aiProvider').value, selectedModel()); });
    $('aiKeyEye').innerHTML = icon('eye', 17);
    $('aiKeyEye').onclick = async () => {
      const k = $('aiKey');
      const prov = $('aiProvider').value;
      const masked = maskedFor(prov);
      if (masked && k.value === masked) {
        // Shu provayderning eski tokenini ochib ko'rsatish (autentifikatsiya bilan)
        try {
          const res = await fetch(apiBase() + '/api/ai/settings/reveal', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() }, body: JSON.stringify({ provider: prov }) });
          const d = await res.json();
          if (d.success) { k.value = d.apiKey; k.type = 'text'; $('aiKeyEye').innerHTML = icon('eye-off', 17); return; }
        } catch (e) {}
        return;
      }
      if (masked && k.type === 'text' && k.value && !k.value.includes('...')) {
        k.value = masked; $('aiKeyEye').innerHTML = icon('eye', 17); return;
      }
      k.type = k.type === 'password' ? 'text' : 'password';
      $('aiKeyEye').innerHTML = icon(k.type === 'password' ? 'eye' : 'eye-off', 17);
    };
    $('aiSaveSettings').onclick = async () => {
      const btn = $('aiSaveSettings'); btn.disabled = true; btn.textContent = L('checking');
      $('aiSettingsErr').textContent = ''; $('aiSettingsOk').textContent = '';
      try {
        const d = await fetchJson('/api/ai/settings', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
          body: JSON.stringify({ provider: $('aiProvider').value, model: selectedModel(), apiKey: keyToSend($('aiProvider').value) })
        }, 25000);
        if (!d.success) throw new Error(localizeAiMsg(d.message) || L('error'));
        delete typedKeys[$('aiProvider').value];
        $('aiSettingsOk').textContent = localizeAiMsg(d.message) + ' (' + d.keyMasked + ')';
        await loadSettings();
        if (!display.length) renderEmpty();
        if (!d.warning) setTimeout(closeSettings, 700); // 503 ogohlantirishi o'qilguncha yopilmaydi
      } catch (e) { $('aiSettingsErr').textContent = localizeAiMsg(e.message); if (/404/.test(e.message)) { $('aiModel').classList.add('ai-attn'); $('aiModel').focus(); } }
      finally { btn.disabled = false; btn.textContent = L('saveTest'); }
    };
    $('aiDisconnect').onclick = async () => {
      const prov = $('aiProvider').value;
      delete typedKeys[prov];
      await fetch(apiBase() + '/api/ai/settings', { method: 'DELETE', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() }, body: JSON.stringify({ provider: prov }) });
      await loadSettings(); closeSettings();
      if (!display.length) renderEmpty();
    };
  });
})();
