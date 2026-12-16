// AI agent chat — reja + jonli qadamlar lentasi + tasdiqlash kartalari
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const token = () => localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
  const apiBase = () => (window.__API_BASE_URL__ || 'https://cloud-api-lb.xojiakbarxasanboyev28.workers.dev').replace(/\/$/, '');
  const LS_KEY = 'cludeAiChat';
  let messages = [];       // backend formati
  let display = [];        // {role, text}
  let configured = false, busy = false, defaults = {}, attached = null; // {mime,data,preview}

  try { const saved = JSON.parse(localStorage.getItem(LS_KEY) || '{}'); messages = saved.messages || []; display = saved.display || []; } catch (e) {}
  const persist = () => { try {
    const clean = messages.slice(-40).map(m => m.images ? { ...m, images: undefined, content: m.content + ' [rasm yuborildi]' } : m);
    const cleanDisplay = display.slice(-60).map(d => d.images ? { ...d, images: d.images.filter(im => !(String(im.url || '').startsWith('data:') && im.url.length > 600000)) } : d);
    localStorage.setItem(LS_KEY, JSON.stringify({ messages: clean, display: cleanDisplay }));
  } catch (e) {} };


  // SVG iconlar (Lucide uslubi, currentColor) — emoji ishlatilmaydi
  const ICONS = {
    'bot': '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V4"/><circle cx="12" cy="4" r="1"/><circle cx="9" cy="14" r="1" fill="currentColor"/><circle cx="15" cy="14" r="1" fill="currentColor"/><path d="M9 18h6"/>',
    'user-round': '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
    'user-plus': '<circle cx="10" cy="8" r="4"/><path d="M2 21c0-4 3.6-6 8-6 1.5 0 2.9.3 4.1.8"/><path d="M19 14v6M16 17h6"/>',
    'sparkles': '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    'settings': '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>',
    'search': '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    'wallet': '<path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2"/><path d="M3 7v10a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14" r="1" fill="currentColor"/>',
    'pen-line': '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    'map-pin': '<path d="M12 21s-7-5.3-7-11a7 7 0 0 1 14 0c0 5.7-7 11-7 11z"/><circle cx="12" cy="10" r="3"/>',
    'check': '<path d="M20 6L9 17l-5-5"/>',
    'x': '<path d="M18 6L6 18M6 6l12 12"/>',
    'triangle-alert': '<path d="M12 3L2 20h20z"/><path d="M12 10v4"/><circle cx="12" cy="17.5" r=".5" fill="currentColor"/>',
    'plus': '<path d="M12 5v14M5 12h14"/>',
    'arrow-up': '<path d="M12 19V5M5 12l7-7 7 7"/>',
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
    'layout-dashboard': '<rect x="3" y="3" width="8" height="10" rx="1"/><rect x="13" y="3" width="8" height="6" rx="1"/><rect x="13" y="11" width="8" height="10" rx="1"/><rect x="3" y="15" width="8" height="6" rx="1"/>',
    'presentation': '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M12 16v3M8 21l4-2 4 2M8 12l3-3 2 2 3-4"/>',
    'refresh': '<path d="M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6"/>',
    'play': '<path d="M6 4l14 8-14 8z"/>',
    'paperclip': '<path d="M21 12.5l-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8L13 5a3.7 3.7 0 0 1 5.2 5.2l-8.2 8.2a1.8 1.8 0 0 1-2.6-2.6L15 8.2"/>'
  };
  const icon = (name, size) => `<svg class="ai-ic" width="${size || 18}" height="${size || 18}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.sparkles}</svg>`;
  window.__aiIcon = icon;

  // Markdown-lite (xavfsiz: avval escape)
  function md(text) {
    const lines = esc(text).split('\n'); let html = '', inList = null, inTable = false;
    const inline = s => s
      .replace(/!\[([^\]]*)\]\((https:\/\/[^)\s]+|data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+)\)/g, (m, alt, url) => `<img class="ai-md-img" src="${url}" alt="${alt}" loading="lazy" data-zoom="${url}">`)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
    for (const line of lines) {
      if (/^\s*\|.*\|\s*$/.test(line)) {
        const cells = line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        if (cells.every(c => /^[-: ]+$/.test(c))) continue;
        if (!inTable) { html += '<table>'; inTable = true; }
        html += '<tr>' + cells.map(c => `<td>${inline(c)}</td>`).join('') + '</tr>'; continue;
      }
      if (inTable) { html += '</table>'; inTable = false; }
      const li = line.match(/^\s*[-•]\s+(.*)/), oli = line.match(/^\s*\d+[.)]\s+(.*)/);
      if (li || oli) {
        const tag = li ? 'ul' : 'ol';
        if (inList !== tag) { if (inList) html += `</${inList}>`; html += `<${tag}>`; inList = tag; }
        html += `<li>${inline((li || oli)[1])}</li>`; continue;
      }
      if (inList) { html += `</${inList}>`; inList = null; }
      if (line.trim()) html += `<p>${inline(line)}</p>`;
    }
    if (inList) html += `</${inList}>`;
    if (inTable) html += '</table>';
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

  function renderEmpty() {
    box().innerHTML = `
    <div class="ai-empty">
      <div class="ai-orb">${icon('bot', 30)}</div>
      <h2>AI agent</h2>
      <p>CRM bo'yicha savol bering yoki buyruq yozing — reja tuzib, qadam-baqadam bajaradi va har bir qadamni ko'rsatib turadi.</p>
      ${configured ? `<div class="ai-chips">
        ${[['triangle-alert', "Qarzdorlarni ko'rsat"], ['calendar-check', 'Bugungi davomat qanday?'], ['chart-column', 'Shu oy daromad qancha?'], ['image-search', 'Toshkent rasmini topib ber'], ['image-plus', "O'quv markazi uchun rasm generatsiya qil"]].map(([ic, c]) => `<button class="ai-chip" data-chip="${esc(c)}">${icon(ic, 15)}${esc(c)}</button>`).join('')}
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

  function addBubble(role, text) {
    const empty = box().querySelector('.ai-empty'); if (empty) empty.remove();
    const wrap = document.createElement('div');
    wrap.className = 'ai-msg ' + role;
    wrap.innerHTML = `<div class="ai-avatar">${icon(role === 'user' ? 'user-round' : 'bot', 17)}</div><div class="ai-bubble"></div>`;
    wrap.querySelector('.ai-bubble').innerHTML = role === 'user' ? esc(text).replace(/\n/g, '<br>') : md(text);
    box().appendChild(wrap); scrollDown();
    return wrap.querySelector('.ai-bubble');
  }

  // Jonli faoliyat bloki: reja + qadamlar. Har bir hodisa turn yozuviga yozilib darhol saqlanadi —
  // xato/limit bo'lsa ham bajarilgan ishlar yo'qolmaydi, sahifa yangilansa ham tiklanadi.
  function newActivity(turn) {
    turn = turn || { role: 'assistant', plan: [], steps: [], answer: '', error: '', images: [], confirmations: [], interrupted: false, userText: '' };
    turn.plan = turn.plan || []; turn.steps = turn.steps || []; turn.images = turn.images || []; turn.confirmations = turn.confirmations || [];
    const empty = box().querySelector('.ai-empty'); if (empty) empty.remove();
    const wrap = document.createElement('div');
    wrap.className = 'ai-msg assistant';
    wrap.innerHTML = `<div class="ai-avatar">${icon('bot', 17)}</div>
      <div class="ai-bubble" style="flex:1;min-width:0">
        <div class="ai-activity open">
          <button class="ai-activity-head" type="button">${icon('list-checks', 16)}<span class="ai-act-title">Ishlayapman...</span><span class="chev">${icon('chevron-down', 16)}</span></button>
          <div class="ai-act-body"><div class="ai-plan" hidden></div><div class="ai-timeline"></div><div class="ai-thinking"><span class="ai-spin"></span><span class="ai-think-label">Reja tuzayapman...</span></div></div>
        </div>
        <div class="ai-answer"></div>
        <div class="ai-summary" hidden></div>
      </div>`;
    box().appendChild(wrap); scrollDown();
    const act = wrap.querySelector('.ai-activity');
    act.querySelector('.ai-activity-head').onclick = () => {
      act.classList.toggle('open');
      act.querySelector('.ai-act-body').style.display = act.classList.contains('open') ? '' : 'none';
    };
    let started = Date.now(), waitTimer = null;
    const clearWait = () => { if (waitTimer) { clearInterval(waitTimer); waitTimer = null; } };
    const api = {
      turn,
      onContinue: null,
      plan(steps, replay) {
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
      thinking(label) { clearWait(); const t = act.querySelector('.ai-thinking'); t.style.display = ''; t.querySelector('.ai-think-label').textContent = label; scrollDown(); },
      wait(seconds) {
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
        clearWait();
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
      stepEnd(ev, el, doneCount, replay) {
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
        const actions = ev.actions?.length ? ev.actions : [{ description: ev.description, icon: ev.icon, danger: ev.danger }];
        const div = document.createElement('div');
        div.className = 'ai-confirm' + (ev.danger ? ' danger' : '');
        div.innerHTML = `<h4>${icon(ev.danger ? 'triangle-alert' : (ev.icon || 'pen-line'), 18)} Tasdiqlaysizmi?${actions.length > 1 ? ` (${actions.length} ta amal)` : ''}</h4>
          ${actions.map(a => `<p class="ai-confirm-item">${icon(a.icon || 'pen-line', 14)} ${esc(a.description)}</p>`).join('')}
          <div class="ai-confirm-btns"><button class="ai-btn ${ev.danger ? 'ai-btn-danger' : 'ai-btn-primary'}" data-yes>${icon('check', 15)} Tasdiqlash</button>
          <button class="ai-btn" data-no>Bekor qilish</button></div>`;
        wrap.querySelector('.ai-answer').appendChild(div); scrollDown();
        const decide = ok => {
          div.querySelectorAll('button').forEach(b => b.disabled = true);
          turn.confirmations.push({ descriptions: actions.map(a => a.description), decision: ok ? 'tasdiqlandi' : 'bekor qilindi' });
          persist(); onDecide(ok);
        };
        div.querySelector('[data-yes]').onclick = () => decide(true);
        div.querySelector('[data-no]').onclick = () => decide(false);
      },
      answer(html, rawText) {
        if (rawText !== undefined) { turn.answer = rawText; persist(); }
        const a = wrap.querySelector('.ai-answer'); const gal = a.querySelector('.ai-gallery'); const conf = a.querySelector('.ai-confirm');
        a.innerHTML = html; if (gal) a.appendChild(gal); if (conf) a.appendChild(conf); bindZoom(a); scrollDown();
      },
      images(imgs, replay) {
        if (!replay) { turn.images.push(...imgs); persist(); }
        const a = wrap.querySelector('.ai-answer');
        let gal = a.querySelector('.ai-gallery');
        if (!gal) { gal = document.createElement('div'); gal.className = 'ai-gallery'; a.appendChild(gal); }
        gal.insertAdjacentHTML('beforeend', imgs.map(im => `
          <figure class="ai-img-card">
            <img src="${esc(im.thumb || im.url)}" alt="${esc(im.title || 'Rasm')}" loading="lazy" data-zoom="${esc(im.url)}">
            <figcaption><span class="ai-img-title">${esc(im.title || '')}</span>
            <span class="ai-img-meta">${esc([im.attribution, im.source].filter(Boolean).join(' · '))}</span>
            <span class="ai-img-btns"><button type="button" class="ai-img-btn" data-zoom-btn="${esc(im.url)}" aria-label="Kattalashtirish">${icon('expand', 14)}</button>
            <a class="ai-img-btn" href="${esc(im.url)}" download target="_blank" rel="noopener" aria-label="Yuklab olish">${icon('download', 14)}</a></span></figcaption>
          </figure>`).join(''));
        bindZoom(gal); scrollDown();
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
      finish(errorMsg) {
        clearWait();
        act.querySelector('.ai-thinking').style.display = 'none';
        // Tugallanmagan qadamlar "to'xtadi" bo'lib qoladi, yo'qolmaydi
        turn.steps.forEach(x => { if (x.status === 'running') { x.status = 'err'; x.summary = x.summary || 'To\'xtab qoldi'; } });
        const secs = ((Date.now() - started) / 1000).toFixed(1);
        if (errorMsg) {
          turn.error = errorMsg; turn.interrupted = true;
          act.querySelector('.ai-act-title').textContent = 'To\'xtadi — bajarilganlar saqlandi';
          this.summary();
        } else {
          turn.interrupted = false;
          act.querySelector('.ai-act-title').textContent = `Bajarildi · ${secs} soniya`;
          if (turn.plan.length) this.planProgress(turn.plan.length);
        }
        persist();
      }
    };
    return api;
  }

  // Saqlangan turnni qayta chizish (sahifa yangilanganda ham reja/qadamlar/natija tiklanadi)
  function restoreTurn(turn, onContinue) {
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
    if (turn.answer) activity.answer(md(turn.answer));
    if (turn.images?.length) activity.images(turn.images, true);
    for (const c of (turn.confirmations || [])) {
      const div = document.createElement('div');
      div.className = 'ai-confirm done';
      div.innerHTML = `<h4>${icon(c.decision === 'tasdiqlandi' ? 'check' : 'x', 16)} ${esc(c.decision)}</h4>${(c.descriptions || []).map(d => `<p class="ai-confirm-item">${esc(d)}</p>`).join('')}`;
      activity.appendToAnswer(div);
    }
    activity.finish(turn.interrupted ? (turn.error || 'To\'xtab qolgan') : null);
    return activity;
  }

  async function streamRequest(path, body, activity, state) {
    const res = await fetch(apiBase() + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
      body: JSON.stringify(body)
    });
    if (!res.ok || !res.body) {
      let msg = 'Server xatosi (' + res.status + ')';
      try { msg = (await res.json()).message || msg; } catch (e) {}
      throw new Error(msg);
    }
    const reader = res.body.getReader(); const dec = new TextDecoder();
    let buf = '', answerText = state.answerText || '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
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
        else if (ev.type === 'tool_start') state.running = activity.stepStart(ev);
        else if (ev.type === 'tool_end') { state.doneCount++; activity.stepEnd(ev, state.running, state.doneCount); state.running = null; }
        else if (ev.type === 'images') activity.images(ev.images || []);
        else if (ev.type === 'text') { answerText += ev.delta; activity.answer(md(answerText), answerText); }
        else if (ev.type === 'confirm_request') { state.confirm = ev; messages = ev.messages || messages; }
        else if (ev.type === 'done') { messages = ev.messages || messages; state.executed = ev.executed || state.executed; }
        else if (ev.type === 'error') { const err = new Error(ev.message); err.executed = ev.executed || []; err.canContinue = ev.canContinue; throw err; }
      }
    }
    state.answerText = answerText;
    return state;
  }

  async function send(text, displayText) {
    text = String(text || '').trim();
    const img = attached; attached = null; renderAttach();
    if ((!text && !img) || busy) return;
    if (!configured) { openSettings(); return; }
    if (!text) text = 'Bu rasmda nima bor? Tasvirlab ber.';
    busy = true; $('aiSend').disabled = true;
    const bub = addBubble('user', displayText || text);
    if (img) bub.insertAdjacentHTML('afterbegin', `<img class="ai-md-img" src="${img.preview}" alt="Yuborilgan rasm">`);
    display.push({ role: 'user', text: displayText || text });
    messages.push(img ? { role: 'user', content: text, images: [{ mime: img.mime, data: img.data }] } : { role: 'user', content: text });
    const turn = { role: 'assistant', plan: [], steps: [], answer: '', error: '', images: [], confirmations: [], interrupted: false, userText: text };
    display.push(turn); persist();
    const activity = newActivity(turn);
    activity.onContinue = continueTurn;
    const state = { doneCount: 0, answerText: '', confirm: null, running: null, executed: [] };
    let errorMsg = null;
    try {
      await streamRequest('/api/ai/chat', { messages }, activity, state);
      while (state.confirm) {
        const ev = state.confirm; state.confirm = null;
        const approved = await new Promise(rs => activity.confirm(ev, rs));
        activity.thinking(approved ? 'Bajarayapman...' : 'Bekor qilindi, davom etyapman...');
        await streamRequest('/api/ai/confirm', { token: ev.token, approved, toolCallId: ev.toolCallId, messages }, activity, state);
      }
    } catch (e) {
      // Xato bo'lsa ham bajarilgan qadamlar va qisman javob joyida qoladi + xulosa chiqadi
      errorMsg = e.message;
      if (e.executed?.length && !turn.steps.length) {
        e.executed.forEach(x => turn.steps.push({ tool: x.tool, icon: 'check', label: x.label, source: 'CRM', status: x.ok ? 'ok' : 'err', summary: x.summary, durationMs: 0 }));
      }
    } finally {
      activity.finish(errorMsg); persist();
      busy = false; $('aiSend').disabled = false;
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

  function renderAttach() {
    const row = $('aiAttachRow'); if (!row) return;
    row.innerHTML = attached ? `<span class="ai-attach-chip"><img src="${attached.preview}" alt=""><button type="button" id="aiAttachRemove" aria-label="Olib tashlash">${icon('x', 13)}</button></span>` : '';
    const rm = $('aiAttachRemove'); if (rm) rm.onclick = () => { attached = null; renderAttach(); };
  }
  async function attachFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const bmp = await createImageBitmap(file).catch(() => null);
    const cv = document.createElement('canvas');
    const scale = bmp ? Math.min(1, 1280 / Math.max(bmp.width, bmp.height)) : 1;
    cv.width = bmp ? Math.round(bmp.width * scale) : 0; cv.height = bmp ? Math.round(bmp.height * scale) : 0;
    if (bmp) cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    const dataUrl = bmp ? cv.toDataURL('image/jpeg', 0.85) : await new Promise(rs => { const r = new FileReader(); r.onload = () => rs(r.result); r.readAsDataURL(file); });
    attached = { mime: 'image/jpeg', data: String(dataUrl).split(',')[1] || '', preview: dataUrl };
    renderAttach(); $('aiInput').focus();
  }

  // Sozlamalar

  const MODEL_DEFAULTS = { groq: 'openai/gpt-oss-120b', gemini: 'gemini-2.5-flash', openai: 'gpt-4o-mini', anthropic: 'claude-sonnet-4-5' };
  const CURATED_MODELS = {
    groq: [
      { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B (tavsiya)' },
      { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B (tez)' },
      { id: 'qwen/qwen3.8-27b', label: 'Qwen3.8 27B' },
      { id: 'openai/gpt-oss-safeguard-20b', label: 'GPT-OSS Safeguard 20B' }
    ],
    gemini: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (tavsiya)' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (kuchli)' },
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' }
    ],
    openai: [
      { id: 'gpt-4o-mini', label: 'GPT-4o mini (tavsiya)' },
      { id: 'gpt-4o', label: 'GPT-4o' },
      { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' }
    ],
    anthropic: [
      { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5 (tavsiya)' },
      { id: 'claude-haiku-4-5', label: 'Claude Haiku 4.5 (tez)' },
      { id: 'claude-opus-4-5', label: 'Claude Opus 4.5 (kuchli)' }
    ]
  };
  let curatedFromServer = null;
  const liveModels = {}; // provider -> [{id,label}]
  function modelDefault(provider) { return (defaults && defaults[provider]) || MODEL_DEFAULTS[provider] || ''; }
  function curatedFor(provider) { return (curatedFromServer && curatedFromServer[provider]) || CURATED_MODELS[provider] || []; }
  function selectedModel() {
    const sel = $('aiModel');
    if (!sel) return '';
    if (sel.value === '__custom') return $('aiModelCustom').value.trim();
    return sel.value;
  }
  function populateModels(provider, keepValue) {
    const sel = $('aiModel'); if (!sel) return;
    const list = liveModels[provider] || curatedFor(provider);
    const want = keepValue || sel.value || modelDefault(provider);
    sel.innerHTML = '';
    list.forEach(m => { const o = document.createElement('option'); o.value = m.id; o.textContent = m.label || m.id; sel.appendChild(o); });
    const custom = document.createElement('option'); custom.value = '__custom'; custom.textContent = 'Boshqa (qo‘lda yozish)'; sel.appendChild(custom);
    if (want && want !== '__custom' && ![...sel.options].some(o => o.value === want)) {
      // Saqlangan model ro'yxatda bo'lmasa ham ko'rinsin
      const o = document.createElement('option'); o.value = want; o.textContent = want; sel.insertBefore(o, custom);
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
    hintEl.textContent = liveModels[providerEl.value]
      ? 'Ro‘yxat kalitingiz bilan provayderdan olindi (' + liveModels[providerEl.value].length + ' ta model).'
      : 'Kalitni kiritib "Modellarni yangilash" bossangiz, mavjud modellar provayderdan olinadi.';
  }
  async function loadSettings() {
    try {
      const res = await fetch(apiBase() + '/api/ai/settings', { headers: { Authorization: 'Bearer ' + token() } });
      const d = await res.json();
      configured = !!d.configured; defaults = d.defaults || {}; curatedFromServer = d.curated || null;
      $('aiStatus').textContent = configured ? `${d.provider} · ${d.model}` : 'Ulanmagan';
      if (configured) { $('aiProvider').value = d.provider; setModelValue(d.provider, d.model); $('aiKey').placeholder = d.keyMasked; } else populateModels($('aiProvider').value);
      $('aiDisconnect').style.display = configured ? '' : 'none';
      updateModelHint();
    } catch (e) { $('aiStatus').textContent = 'Serverga ulanib bo\'lmadi'; }
  }
  function openSettings() { updateModelHint(); $('aiSettingsModal').classList.add('open'); $('aiSettingsErr').textContent = ''; $('aiSettingsOk').textContent = ''; }
  function closeSettings() { $('aiSettingsModal').classList.remove('open'); }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!token()) return;
    $('aiOpenSettings').innerHTML = icon('settings', 18);
    $('aiSend').innerHTML = icon('arrow-up', 19);
    $('aiNewChat').insertAdjacentHTML('afterbegin', icon('plus', 15) + ' ');
    await loadSettings();
    if (display.length) display.forEach(m => {
      if (m.role === 'assistant' && (m.steps || m.plan)) restoreTurn(m, continueTurn);
      else addBubble(m.role, m.text || '');
    });
    else renderEmpty();
    const input = $('aiInput');
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const v = input.value; input.value = ''; input.style.height = 'auto'; send(v); }
    });
    input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 140) + 'px'; });
    $('aiSend').onclick = () => { const v = input.value; input.value = ''; input.style.height = 'auto'; send(v); };
    $('aiAttachBtn').innerHTML = icon('image-plus', 19);
    $('aiAttachBtn').onclick = () => $('aiFile').click();
    $('aiFile').onchange = e => { attachFile(e.target.files[0]); e.target.value = ''; };
    input.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/')); if (f) attachFile(f); });
    $('aiNewChat').onclick = () => { messages = []; display = []; persist(); renderEmpty(); };
    $('aiOpenSettings').onclick = openSettings;
    $('aiSettingsClose').onclick = closeSettings;
    $('aiSettingsModal').addEventListener('click', e => { if (e.target.id === 'aiSettingsModal') closeSettings(); });
    const hints = { groq: "Bepul Groq kalit: console.groq.com → API Keys → Create API Key. Juda tez ishlaydi.", gemini: 'Bepul Gemini kalit: aistudio.google.com → Get API key. Rasm generatsiya ham ishlaydi.', openai: 'OpenAI kalit: platform.openai.com → API keys. Rasm generatsiya ham ishlaydi.', anthropic: 'Claude kalit: console.anthropic.com → API Keys.' };
    const setHint = () => { const h = $('aiKeyHint'); if (h) h.textContent = 'Kalit serverda shifrlangan saqlanadi, hech kimga ko\'rinmaydi. ' + (hints[$('aiProvider').value] || ''); };
    $('aiProvider').onchange = () => { populateModels($('aiProvider').value, modelDefault($('aiProvider').value)); setHint(); updateModelHint(); };
    $('aiModel').addEventListener('change', () => { $('aiModel').classList.remove('ai-attn'); syncCustomVisibility(); });
    $('aiRefreshModels').onclick = async () => {
      const btn = $('aiRefreshModels'); btn.disabled = true; btn.textContent = 'Olyapman...';
      $('aiSettingsErr').textContent = '';
      try {
        const provider = $('aiProvider').value;
        const res = await fetch(apiBase() + '/api/ai/models', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
          body: JSON.stringify({ provider, apiKey: $('aiKey').value.trim() })
        });
        const d = await res.json();
        if (!d.success) throw new Error(d.message || 'Xato');
        liveModels[provider] = d.models || [];
        const cur = selectedModel();
        populateModels(provider, liveModels[provider].some(m => m.id === cur) ? cur : modelDefault(provider));
        updateModelHint();
        $('aiSettingsOk').textContent = liveModels[provider].length + ' ta model topildi, ro‘yxatdan tanlang.';
      } catch (e) { $('aiSettingsErr').textContent = e.message; }
      finally { btn.disabled = false; btn.textContent = 'Modellarni yangilash'; }
    };
    setHint(); updateModelHint();
    $('aiKeyEye').innerHTML = icon('eye', 17);
    $('aiKeyEye').onclick = () => { const k = $('aiKey'); k.type = k.type === 'password' ? 'text' : 'password'; $('aiKeyEye').innerHTML = icon(k.type === 'password' ? 'eye' : 'eye-off', 17); };
    $('aiSaveSettings').onclick = async () => {
      const btn = $('aiSaveSettings'); btn.disabled = true; btn.textContent = 'Tekshiryapman...';
      $('aiSettingsErr').textContent = ''; $('aiSettingsOk').textContent = '';
      try {
        const res = await fetch(apiBase() + '/api/ai/settings', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
          body: JSON.stringify({ provider: $('aiProvider').value, model: selectedModel(), apiKey: $('aiKey').value.trim() })
        });
        const d = await res.json();
        if (!d.success) throw new Error(d.message || 'Xato');
        $('aiSettingsOk').textContent = d.message + ' (' + d.keyMasked + ')';
        $('aiKey').value = '';
        await loadSettings();
        if (!display.length) renderEmpty();
        setTimeout(closeSettings, 700);
      } catch (e) { $('aiSettingsErr').textContent = e.message; if (/404/.test(e.message)) { $('aiModel').classList.add('ai-attn'); $('aiModel').focus(); } }
      finally { btn.disabled = false; btn.textContent = 'Saqlash va tekshirish'; }
    };
    $('aiDisconnect').onclick = async () => {
      await fetch(apiBase() + '/api/ai/settings', { method: 'DELETE', headers: { Authorization: 'Bearer ' + token() } });
      await loadSettings(); closeSettings();
      if (!display.length) renderEmpty();
    };
  });
})();
