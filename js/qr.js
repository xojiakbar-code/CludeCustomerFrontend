// QR panel: o'quvchi tanlash -> 1 ta aqlli QR, kamera bilan skaner -> davomat
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let students = [], current = null, stream = null, scanning = false, lastScan = '';

  function scanUrl(token) { return location.origin + '/qr-scan.html?t=' + encodeURIComponent(token); }

  function showQR(st) {
    current = st;
    $('qrName').textContent = st.fullName;
    $('qrGroup').textContent = st.group || '';
    const box = $('qrBox'); box.innerHTML = '';
    if (window.QRCode) new QRCode(box, { text: scanUrl(st.token), width: 260, height: 260, correctLevel: QRCode.CorrectLevel.M });
    else box.innerHTML = '<p style="color:#111;word-break:break-all;padding:12px">' + esc(scanUrl(st.token)) + '</p>';
    $('qrCard').style.display = 'block';
    document.querySelectorAll('.qr-student').forEach(el => el.classList.toggle('active', el.dataset.id === st.id));
  }

  function renderList(filter) {
    const q = (filter || '').toLowerCase();
    const list = students.filter(s => !q || s.fullName.toLowerCase().includes(q) || (s.group || '').toLowerCase().includes(q));
    $('qrList').innerHTML = list.length ? list.map(s =>
      `<button type="button" class="qr-student" data-id="${esc(s.id)}">
         <span class="qr-ava">${esc((s.fullName || '?').trim().charAt(0).toUpperCase())}</span>
         <span class="qr-student-text"><b>${esc(s.fullName)}</b><small>${esc(s.group || '')}</small></span>
         <i class="fas fa-qrcode"></i>
       </button>`).join('')
      : '<p class="text-muted" style="padding:16px">O\'quvchi topilmadi</p>';
    document.querySelectorAll('.qr-student').forEach(el =>
      el.addEventListener('click', () => showQR(students.find(s => s.id === el.dataset.id))));
    if (current) document.querySelectorAll('.qr-student').forEach(el => el.classList.toggle('active', el.dataset.id === current.id));
  }

  async function load() {
    try {
      const r = await API.request('/api/qr/students', {}, 0, false);
      students = (r && r.data) || [];
      renderList('');
      if (students.length) showQR(students[0]);
      else $('qrEmpty').style.display = 'block';
    } catch (e) {
      $('qrList').innerHTML = '<p style="padding:16px;color:#e5484d">Yuklab bo\'lmadi. Sahifani yangilang.</p>';
    }
  }

  function resultHtml(d, markedMsg) {
    const lessons = (d.todayLessons || []).map(l =>
      `<div class="qr-lesson"><i class="fas fa-book"></i> ${esc(l.subject || l.group || 'Dars')} ${l.startTime ? esc(l.startTime) + '–' + esc(l.endTime) : ''} ${l.group ? '(' + esc(l.group) + ')' : ''}</div>`).join('');
    const att = d.attendance === 'present' ? '<span class="qr-badge ok">Davomat: Keldi ✓</span>'
      : d.attendance ? '<span class="qr-badge warn">Davomat: ' + esc(d.attendance) + '</span>'
      : '<span class="qr-badge">Davomat belgilanmagan</span>';
    return `<h3>${esc(d.student.fullName)}</h3>
      <p class="text-muted">${esc(d.student.group || '')}${d.student.teacher ? ' • ' + esc(d.student.teacher) : ''}</p>
      ${d.hasLessonToday ? '<span class="qr-badge ok">Bugun darsi bor</span>' : '<span class="qr-badge warn">Bugun darsi yo\'q</span>'} ${att}
      ${lessons}${markedMsg ? '<p class="qr-marked">' + esc(markedMsg) + '</p>' : ''}`;
  }

  async function checkin(token) {
    const box = $('scanResult'); box.style.display = 'block';
    box.innerHTML = '<p class="text-muted">Tekshirilmoqda...</p>';
    try {
      const r = await API.request('/api/qr/checkin/' + encodeURIComponent(token), { method: 'POST' }, 0, false);
      const msg = r.marked ? 'Davomat belgilandi: Keldi ✓'
        : r.reason === 'already' ? 'Davomat allaqachon belgilangan'
        : r.reason === 'no_lesson' ? 'Bugun darsi yo\'q — davomat belgilanmadi'
        : r.reason === 'locked' ? 'Davomat muzlatilgan — belgilanmadi' : '';
      box.innerHTML = resultHtml(r, msg);
    } catch (e) { box.innerHTML = '<p style="color:#e5484d">QR noto\'g\'ri yoki eskirgan</p>'; }
  }

  async function startScan() {
    if (scanning) return stopScan();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    } catch (e) { alert('Kameraga ruxsat berilmadi'); return; }
    scanning = true; lastScan = '';
    $('scanBtn').innerHTML = '<i class="fas fa-stop"></i> Skanerni to\'xtatish';
    const video = $('scanVideo'); video.style.display = 'block';
    video.srcObject = stream; await video.play();
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
    (function tick() {
      if (!scanning) return;
      if (video.readyState === video.HAVE_ENOUGH_DATA && window.jsQR) {
        canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(img.data, img.width, img.height);
        if (code && code.data && code.data !== lastScan) {
          lastScan = code.data;
          let token = code.data;
          try { token = new URL(code.data).searchParams.get('t') || code.data; } catch (e) {}
          if (navigator.vibrate) navigator.vibrate(120);
          checkin(token);
          setTimeout(() => { lastScan = ''; }, 4000);
        }
      }
      requestAnimationFrame(tick);
    })();
  }
  function stopScan() {
    scanning = false;
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    $('scanVideo').style.display = 'none';
    $('scanBtn').innerHTML = '<i class="fas fa-camera"></i> Kamera bilan skanerlash';
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!API.getToken()) { location.replace('index.html'); return; }
    $('qrSearch').addEventListener('input', e => renderList(e.target.value));
    $('scanBtn').addEventListener('click', startScan);
    $('qrDownload').addEventListener('click', () => {
      const img = document.querySelector('#qrBox img'), cv = document.querySelector('#qrBox canvas');
      const a = document.createElement('a');
      a.href = img ? img.src : (cv ? cv.toDataURL() : '');
      a.download = 'qr-' + (current ? current.fullName.replace(/\s+/g, '-') : 'student') + '.png';
      a.click();
    });
    $('qrPrint').addEventListener('click', () => window.print());
    $('qrRegen').addEventListener('click', async () => {
      if (!confirm('Barcha eski QR kodlar ishlamay qoladi. Davom etasizmi?')) return;
      await API.request('/api/qr/regenerate', { method: 'POST' }, 0, false);
      current = null; load();
    });
    load();
  });
})();
