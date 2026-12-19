// Ommaviy QR skan sahifasi: o'quvchi + bugungi dars; admin qurilmada davomat tugmasi
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const API_BASE = 'https://cloud-api-lb.xojiakbarxasanboyev28.workers.dev';
  const token = new URLSearchParams(location.search).get('t') || '';
  const adminToken = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');

  function render(d, msg) {
    const lessons = (d.todayLessons || []).map(l =>
      `<div class="lesson"><span>${esc(l.subject || l.group || 'Dars')}${l.group && l.subject ? ' • ' + esc(l.group) : ''}</span><b>${esc(l.startTime)}${l.endTime ? '–' + esc(l.endTime) : ''}</b></div>`).join('');
    $('card').innerHTML = `
      <div class="ava">${d.student.avatar ? `<img src="${esc(d.student.avatar)}" alt="">` : esc((d.student.fullName || '?').trim().charAt(0).toUpperCase())}</div>
      <h1>${esc(d.student.fullName)}</h1>
      <p class="muted">${esc(d.student.group || '')}${d.student.teacher ? ' • ' + esc(d.student.teacher) : ''}</p>
      <div class="badges">
        ${d.hasLessonToday ? '<span class="badge ok">Bugun darsi bor</span>' : '<span class="badge warn">Bugun darsi yo\'q</span>'}
        ${d.attendance === 'present' ? '<span class="badge ok">Keldi ✓</span>' : d.attendance ? '<span class="badge warn">Davomat: ' + esc({absent:'Kelmadi',late:'Kechikdi',excused:'Sababli'}[d.attendance] || d.attendance) + '</span>' : '<span class="badge">Davomat belgilanmagan</span>'}
        ${d.student.status && d.student.status !== 'active' ? '<span class="badge warn">O\'quvchi faol emas</span>' : ''}
      </div>
      ${lessons}
      <p class="muted small">${esc(d.date)} • ${esc(d.time)}</p>
      ${msg ? '<p class="msg">' + esc(msg) + '</p>' : ''}
      ${adminToken && d.hasLessonToday && !d.attendance && (!d.student.status || d.student.status === 'active') ? '<button id="markBtn" class="mark">Davomatni belgilash: Keldi</button>' : ''}
      <p class="brand"><i class="fas fa-crown"></i> CludeCRM</p>`;
    const btn = $('markBtn');
    if (btn) btn.addEventListener('click', async () => {
      btn.disabled = true; btn.textContent = 'Belgilanmoqda...';
      try {
        const r = await fetch(API_BASE + '/api/qr/checkin/' + encodeURIComponent(token), {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + adminToken }
        });
        const d2 = await r.json();
        if (d2.success) render(d2, d2.marked ? 'Davomat belgilandi ✓' : 'Davomat allaqachon belgilangan');
        else render(d, d2.message || 'Xatolik');
      } catch (e) { btn.disabled = false; btn.textContent = 'Qayta urinish'; }
    });
  }

  (async () => {
    if (!token) { $('card').innerHTML = '<h1>QR topilmadi</h1>'; return; }
    try {
      const r = await fetch(API_BASE + '/api/qr/public/' + encodeURIComponent(token));
      const d = await r.json();
      if (!d.success) { $('card').innerHTML = '<h1>' + esc(d.message || 'QR noto\'g\'ri') + '</h1>'; return; }
      render(d);
    } catch (e) {
      $('card').innerHTML = '<h1>Serverga ulanib bo\'lmadi</h1><p class="muted">Biroz kutib, sahifani yangilang</p>';
    }
  })();
})();
