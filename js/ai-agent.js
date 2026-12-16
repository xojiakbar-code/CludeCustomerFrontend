// AI agent chat — reja + jonli qadamlar lentasi + tasdiqlash kartalari
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const token = () => localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
  const apiBase = () => (window.__API_BASE_URL__ || 'https://cloud-api-lb.xojiakbarxasanboyev28.workers.dev').replace(/\/$/, '');
  const LS_KEY = 'cludeAiChat';
  let messages = [];       // backend formati
  let display = [];        // {role, text}
  let configured = false, busy = false, defaults = {};

  try { const saved = JSON.parse(localStorage.getItem(LS_KEY) || '{}'); messages = saved.messages || []; display = saved.display || []; } catch (e) {}
  const persist = () => { try { localStorage.setItem(LS_KEY, JSON.stringify({ messages: messages.slice(-40), display: display.slice(-60) })); } catch (e) {} };

  // Markdown-lite (xavfsiz: avval escape)
  function md(text) {
    const lines = esc(text).split('\n'); let html = '', inList = null, inTable = false;
    const inline = s => s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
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

  function renderEmpty() {
    box().innerHTML = `
    <div class="ai-empty">
      <div class="ai-orb"><i class="fas fa-wand-magic-sparkles"></i></div>
      <h2>AI agent</h2>
      <p>CRM bo'yicha savol bering yoki buyruq yozing — reja tuzib, qadam-baqadam bajaradi va har bir qadamni ko'rsatib turadi.</p>
      ${configured ? `<div class="ai-chips">
        ${["Qarzdorlarni ko'rsat", 'Bugungi davomat qanday?', 'Shu oy daromad qancha?', "Yangi o'quvchi qo'shmoqchiman"].map(c => `<button class="ai-chip" data-chip="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>` : `<div class="ai-setup">
        <strong>Avval AI ni ulang (bepul):</strong>
        <ol>
          <li><b>aistudio.google.com</b> ga kiring (Google hisob bilan)</li>
          <li><b>Get API key</b> → <b>Create API key</b> bosing</li>
          <li>Kalitni nusxalab, shu yerdagi ⚙️ sozlamalarga joylashtiring</li>
        </ol>
        <button class="ai-btn ai-btn-primary" id="aiOpenSettings2">⚙️ Kalit kiritish</button>
      </div>`}
    </div>`;
    box().querySelectorAll('[data-chip]').forEach(b => b.onclick = () => send(b.dataset.chip));
    const s = $('aiOpenSettings2'); if (s) s.onclick = openSettings;
  }

  function addBubble(role, text) {
    const empty = box().querySelector('.ai-empty'); if (empty) empty.remove();
    const wrap = document.createElement('div');
    wrap.className = 'ai-msg ' + role;
    wrap.innerHTML = `<div class="ai-avatar"><i class="fas ${role === 'user' ? 'fa-user' : 'fa-wand-magic-sparkles'}"></i></div><div class="ai-bubble"></div>`;
    wrap.querySelector('.ai-bubble').innerHTML = role === 'user' ? esc(text).replace(/\n/g, '<br>') : md(text);
    box().appendChild(wrap); scrollDown();
    return wrap.querySelector('.ai-bubble');
  }

  // Jonli faoliyat bloki: reja + qadamlar
  function newActivity() {
    const empty = box().querySelector('.ai-empty'); if (empty) empty.remove();
    const wrap = document.createElement('div');
    wrap.className = 'ai-msg assistant';
    wrap.innerHTML = `<div class="ai-avatar"><i class="fas fa-wand-magic-sparkles"></i></div>
      <div class="ai-bubble" style="flex:1;min-width:0">
        <div class="ai-activity open">
          <button class="ai-activity-head" type="button"><i class="fas fa-list-check"></i><span class="ai-act-title">Ishlayapman...</span><i class="fas fa-chevron-down chev"></i></button>
          <div class="ai-act-body"><div class="ai-plan" hidden></div><div class="ai-timeline"></div><div class="ai-thinking"><span class="ai-spin"></span><span class="ai-think-label">Reja tuzayapman...</span></div></div>
        </div>
        <div class="ai-answer"></div>
      </div>`;
    box().appendChild(wrap); scrollDown();
    const act = wrap.querySelector('.ai-activity');
    act.querySelector('.ai-activity-head').onclick = () => {
      act.classList.toggle('open');
      act.querySelector('.ai-act-body').style.display = act.classList.contains('open') ? '' : 'none';
    };
    let planSteps = [], started = Date.now();
    return {
      plan(steps) {
        planSteps = steps;
        const p = act.querySelector('.ai-plan'); p.hidden = false;
        p.innerHTML = steps.map((s, i) => `<div class="ai-plan-step" data-i="${i}"><span class="box"></span><span>${esc(s)}</span></div>`).join('');
        this.thinking('Bajarayapman...');
        scrollDown();
      },
      planProgress(doneCount) {
        act.querySelectorAll('.ai-plan-step').forEach((el, i) => {
          el.classList.toggle('done', i < doneCount);
          el.classList.toggle('active', i === doneCount);
          el.querySelector('.box').innerHTML = i < doneCount ? '<i class="fas fa-check"></i>' : '';
        });
      },
      thinking(label) { const t = act.querySelector('.ai-thinking'); t.style.display = ''; t.querySelector('.ai-think-label').textContent = label; scrollDown(); },
      stepStart(ev) {
        const tl = act.querySelector('.ai-timeline');
        const el = document.createElement('div');
        el.className = 'ai-step running'; el.dataset.tool = ev.tool;
        const argHint = ev.args && (ev.args.query || ev.args.idOrName || ev.args.personIdOrName || ev.args.fullName || ev.args.name);
        el.innerHTML = `<span class="dot"><span class="ai-spin"></span></span><div class="ai-step-body">
          <div class="ai-step-label">${esc(ev.label)}${argHint ? `: “${esc(argHint)}”` : ''}</div>
          <div class="ai-step-source">📍 ${esc(ev.source || 'CRM')}</div>
          <div class="ai-step-summary"></div></div><span class="ai-step-time"></span>`;
        tl.appendChild(el); scrollDown();
        return el;
      },
      stepEnd(ev, el, doneCount) {
        el = el || act.querySelector(`.ai-step.running[data-tool="${ev.tool}"]`);
        if (el) {
          el.className = 'ai-step ' + (ev.ok ? 'ok' : 'err');
          el.querySelector('.dot').innerHTML = `<i class="fas ${ev.ok ? 'fa-check' : 'fa-xmark'}"></i>`;
          el.querySelector('.ai-step-summary').textContent = ev.summary || '';
          el.querySelector('.ai-step-time').textContent = ev.durationMs ? (ev.durationMs / 1000).toFixed(1) + 's' : '';
        }
        if (planSteps.length) this.planProgress(Math.min(doneCount, planSteps.length));
        scrollDown();
      },
      confirm(ev, onDecide) {
        const div = document.createElement('div');
        div.className = 'ai-confirm' + (ev.danger ? ' danger' : '');
        div.innerHTML = `<h4>${ev.danger ? '⚠️' : '✍️'} Tasdiqlaysizmi?</h4><p>${esc(ev.description)}</p>
          <div class="ai-confirm-btns"><button class="ai-btn ${ev.danger ? 'ai-btn-danger' : 'ai-btn-primary'}" data-yes>✅ Tasdiqlash</button>
          <button class="ai-btn" data-no>Bekor qilish</button></div>`;
        wrap.querySelector('.ai-answer').appendChild(div); scrollDown();
        div.querySelector('[data-yes]').onclick = () => { div.querySelectorAll('button').forEach(b => b.disabled = true); onDecide(true); };
        div.querySelector('[data-no]').onclick = () => { div.querySelectorAll('button').forEach(b => b.disabled = true); onDecide(false); };
      },
      answer(html) { wrap.querySelector('.ai-answer').innerHTML = html; scrollDown(); },
      finish() {
        act.querySelector('.ai-thinking').style.display = 'none';
        const secs = ((Date.now() - started) / 1000).toFixed(1);
        act.querySelector('.ai-act-title').textContent = `Bajarildi · ${secs} soniya`;
        if (planSteps.length) this.planProgress(planSteps.length);
      }
    };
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
        else if (ev.type === 'plan') activity.plan(ev.steps);
        else if (ev.type === 'tool_start') state.running = activity.stepStart(ev);
        else if (ev.type === 'tool_end') { state.doneCount++; activity.stepEnd(ev, state.running, state.doneCount); state.running = null; }
        else if (ev.type === 'text') { answerText += ev.delta; activity.answer(md(answerText)); }
        else if (ev.type === 'confirm_request') { state.confirm = ev; messages = ev.messages || messages; }
        else if (ev.type === 'done') { messages = ev.messages || messages; }
        else if (ev.type === 'error') throw new Error(ev.message);
      }
    }
    state.answerText = answerText;
    return state;
  }

  async function send(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    if (!configured) { openSettings(); return; }
    busy = true; $('aiSend').disabled = true;
    addBubble('user', text);
    display.push({ role: 'user', text });
    messages.push({ role: 'user', content: text });
    const activity = newActivity();
    const state = { doneCount: 0, answerText: '', confirm: null, running: null };
    try {
      await streamRequest('/api/ai/chat', { messages }, activity, state);
      while (state.confirm) {
        const ev = state.confirm; state.confirm = null;
        const approved = await new Promise(rs => activity.confirm(ev, rs));
        activity.thinking(approved ? 'Bajarayapman...' : 'Bekor qilindi, davom etyapman...');
        await streamRequest('/api/ai/confirm', { token: ev.token, approved, toolCallId: ev.toolCallId, messages }, activity, state);
      }
      if (state.answerText) display.push({ role: 'assistant', text: state.answerText });
    } catch (e) {
      activity.answer(md('⚠️ ' + e.message));
      display.push({ role: 'assistant', text: '⚠️ ' + e.message });
    } finally {
      activity.finish(); persist();
      busy = false; $('aiSend').disabled = false;
      $('aiInput').focus();
    }
  }

  // Sozlamalar
  async function loadSettings() {
    try {
      const res = await fetch(apiBase() + '/api/ai/settings', { headers: { Authorization: 'Bearer ' + token() } });
      const d = await res.json();
      configured = !!d.configured; defaults = d.defaults || {};
      $('aiStatus').textContent = configured ? `${d.provider} · ${d.model}` : 'Ulanmagan';
      if (configured) { $('aiProvider').value = d.provider; $('aiModel').value = d.model; $('aiKey').placeholder = d.keyMasked; }
      $('aiDisconnect').style.display = configured ? '' : 'none';
    } catch (e) { $('aiStatus').textContent = 'Serverga ulanib bo\'lmadi'; }
  }
  function openSettings() { $('aiSettingsModal').classList.add('open'); $('aiSettingsErr').textContent = ''; $('aiSettingsOk').textContent = ''; }
  function closeSettings() { $('aiSettingsModal').classList.remove('open'); }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!token()) return;
    await loadSettings();
    if (display.length) display.forEach(m => addBubble(m.role, m.text));
    else renderEmpty();
    const input = $('aiInput');
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const v = input.value; input.value = ''; input.style.height = 'auto'; send(v); }
    });
    input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 140) + 'px'; });
    $('aiSend').onclick = () => { const v = input.value; input.value = ''; input.style.height = 'auto'; send(v); };
    $('aiNewChat').onclick = () => { messages = []; display = []; persist(); renderEmpty(); };
    $('aiOpenSettings').onclick = openSettings;
    $('aiSettingsClose').onclick = closeSettings;
    $('aiSettingsModal').addEventListener('click', e => { if (e.target.id === 'aiSettingsModal') closeSettings(); });
    $('aiProvider').onchange = e => { $('aiModel').value = defaults[e.target.value] || ''; };
    $('aiKeyEye').onclick = () => { const k = $('aiKey'); k.type = k.type === 'password' ? 'text' : 'password'; };
    $('aiSaveSettings').onclick = async () => {
      const btn = $('aiSaveSettings'); btn.disabled = true; btn.textContent = 'Tekshiryapman...';
      $('aiSettingsErr').textContent = ''; $('aiSettingsOk').textContent = '';
      try {
        const res = await fetch(apiBase() + '/api/ai/settings', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
          body: JSON.stringify({ provider: $('aiProvider').value, model: $('aiModel').value.trim(), apiKey: $('aiKey').value.trim() })
        });
        const d = await res.json();
        if (!d.success) throw new Error(d.message || 'Xato');
        $('aiSettingsOk').textContent = d.message + ' (' + d.keyMasked + ')';
        $('aiKey').value = '';
        await loadSettings();
        if (!display.length) renderEmpty();
        setTimeout(closeSettings, 700);
      } catch (e) { $('aiSettingsErr').textContent = e.message; }
      finally { btn.disabled = false; btn.textContent = 'Saqlash va tekshirish'; }
    };
    $('aiDisconnect').onclick = async () => {
      await fetch(apiBase() + '/api/ai/settings', { method: 'DELETE', headers: { Authorization: 'Bearer ' + token() } });
      await loadSettings(); closeSettings();
      if (!display.length) renderEmpty();
    };
  });
})();
