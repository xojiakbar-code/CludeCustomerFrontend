/* b132: cached brand/logo/avatar before first paint (no flash, no observer loop) */
(function () {
  var cache = null;
  try {
    cache = JSON.parse(localStorage.getItem('cludeBrandCache') || 'null');
    if (!cache) {
      var u = JSON.parse(localStorage.getItem('customerUser') || sessionStorage.getItem('customerUser') || 'null');
      if (u) cache = { brandName: u.brandName || u.brandname, logo: u.logo, avatar: u.avatar, fullName: u.fullName || u.fullname, schoolName: u.schoolName || u.schoolname };
    }
  } catch (e) {}
  if (!cache) return;
  var brand = cache.brandName === 'Clude CRM' ? 'CludeCRM' : (cache.brandName || 'CludeCRM');
  var pref = 'transparent';
  try { pref = localStorage.getItem('logoBgPreference') || 'transparent'; } catch (e) {}

  function media(url, videoRe, css, attr) {
    var isVideo = videoRe.test(url);
    var n = document.createElement(isVideo ? 'video' : 'img');
    n.setAttribute(attr, String(url));
    n.style.cssText = css;
    if (isVideo) { n.autoplay = true; n.loop = true; n.muted = true; n.setAttribute('muted',''); n.setAttribute('playsinline',''); n.preload = 'auto'; }
    else n.alt = brand;
    n.src = url;
    return n;
  }

  var applying = false;
  function apply() {
    if (applying) return;
    applying = true;
    try {
      document.querySelectorAll('.brand-name').forEach(function (el) {
        if (el.textContent !== brand) el.textContent = brand;
      });
      if (cache.logo) document.querySelectorAll('.brand-icon').forEach(function (el) {
        var cur = el.querySelector('img,video');
        if (cur && cur.getAttribute('data-logo-src') === String(cache.logo)) return;
        el.classList.add('has-logo');
        el.style.setProperty('width','44px','important'); el.style.setProperty('height','44px','important');
        el.style.setProperty('display','flex','important'); el.style.setProperty('align-items','center','important');
        el.style.setProperty('justify-content','center','important');
        el.style.setProperty('border','1px solid var(--border-color)','important');
        el.style.setProperty('border-radius','8px','important'); el.style.setProperty('overflow','hidden','important');
        el.style.setProperty('background', pref === 'white' ? '#ffffff' : 'transparent','important');
        el.style.setProperty('padding', pref === 'white' ? '2px' : '0','important');
        el.replaceChildren(media(cache.logo, /\.(mp4|webm|mov|m4v)(\?|#|$)/i,
          'width:100%;height:100%;object-fit:contain;object-position:center;transform:none;background:transparent;border-radius:7px;display:block;', 'data-logo-src'));
      });
      if (cache.avatar) document.querySelectorAll('.user-avatar').forEach(function (el) {
        var cur = el.querySelector('img[data-avatar-src],video[data-avatar-src]');
        if (cur && cur.getAttribute('data-avatar-src') === String(cache.avatar)) return;
        el.style.overflow = 'hidden';
        var span = el.querySelector('#userInitial') || el.querySelector('span');
        if (span && span.style.display !== 'none') span.style.display = 'none';
        if (cur) cur.remove();
        el.appendChild(media(cache.avatar, /\.(mp4|webm|mov|m4v)(\?|#|$)/i,
          'width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;', 'data-avatar-src'));
      });
      var nameEl = document.getElementById('userName');
      if (nameEl && cache.fullName && nameEl.textContent !== cache.fullName) nameEl.textContent = cache.fullName;
      var schoolEl = document.getElementById('schoolName');
      if (schoolEl && cache.schoolName && schoolEl.textContent !== cache.schoolName) schoolEl.textContent = cache.schoolName;
    } catch (e) { /* never block page render */ }
    applying = false;
  }

  // b132 fix: observer must NOT react to its own writes (b130/b131 loop froze
  // rendering -> black page). Disconnect while applying, only re-apply when a
  // brand/avatar element first appears, and hard-stop after DOMContentLoaded.
  var obs = null;
  var stopped = false;
  function stop() {
    stopped = true;
    if (obs) { obs.disconnect(); obs = null; }
  }
  function applyGuarded() {
    if (stopped) return;
    if (obs) obs.disconnect();
    apply();
    if (!stopped && obs) obs.observe(document.documentElement, { childList: true, subtree: true });
  }
  try {
    obs = new MutationObserver(function (records) {
      // Ignore mutations caused by our own apply (already disconnected then),
      // and ignore unrelated churn: only act if a target element appeared.
      for (var i = 0; i < records.length; i++) {
        var added = records[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (n.nodeType !== 1) continue;
          if ((n.classList && (n.classList.contains('brand-name') || n.classList.contains('brand-icon') || n.classList.contains('user-avatar'))) ||
              (n.querySelector && n.querySelector('.brand-name,.brand-icon,.user-avatar,#userName,#schoolName'))) {
            applyGuarded();
            return;
          }
        }
      }
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) { obs = null; }
  document.addEventListener('DOMContentLoaded', function () { apply(); stop(); });
  setTimeout(function () { apply(); stop(); }, 3000); // failsafe: never observe forever
  window.__cludeBrandCache = cache;
})();
