/* b130: cached brand/logo/avatar before first paint (no CludeCRM+crown flash) */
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
    n.setAttribute(attr, String(url).split('?')[0]);
    n.style.cssText = css;
    if (isVideo) { n.autoplay = true; n.loop = true; n.muted = true; n.setAttribute('muted',''); n.setAttribute('playsinline',''); n.preload = 'auto'; }
    else n.alt = brand;
    n.src = url;
    return n;
  }
  function apply() {
    var done = true;
    document.querySelectorAll('.brand-name').forEach(function (el) { el.textContent = brand; });
    document.querySelectorAll('.brand-icon').forEach(function (el) {
      if (!cache.logo) return;
      el.classList.add('has-logo');
      el.style.setProperty('width','44px','important'); el.style.setProperty('height','44px','important');
      el.style.setProperty('display','flex','important'); el.style.setProperty('align-items','center','important');
      el.style.setProperty('justify-content','center','important');
      el.style.setProperty('border','1px solid var(--border-color)','important');
      el.style.setProperty('border-radius','8px','important'); el.style.setProperty('overflow','hidden','important');
      el.style.setProperty('background', pref === 'white' ? '#ffffff' : 'transparent','important');
      el.style.setProperty('padding', pref === 'white' ? '2px' : '0','important');
      var cur = el.querySelector('img,video');
      if (!cur || cur.getAttribute('data-logo-src') !== String(cache.logo).split('?')[0]) {
        el.replaceChildren(media(cache.logo, /\.(mp4|webm)(\?|#|$)/i,
          'width:100%;height:100%;object-fit:contain;object-position:center;transform:none;background:transparent;border-radius:7px;display:block;', 'data-logo-src'));
      }
    });
    if (cache.avatar) document.querySelectorAll('.user-avatar').forEach(function (el) {
      el.style.overflow = 'hidden';
      var span = el.querySelector('#userInitial') || el.querySelector('span');
      var cur = el.querySelector('img[data-avatar-src],video[data-avatar-src]');
      if (span) span.style.display = 'none';
      if (!cur || cur.getAttribute('data-avatar-src') !== String(cache.avatar).split('?')[0]) {
        if (cur) cur.remove();
        el.appendChild(media(cache.avatar, /\.(mp4|webm|mov|m4v)(\?|#|$)/i,
          'width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;', 'data-avatar-src'));
      }
    });
    var nameEl = document.getElementById('userName');
    if (nameEl && cache.fullName) nameEl.textContent = cache.fullName;
    var schoolEl = document.getElementById('schoolName');
    if (schoolEl && cache.schoolName) schoolEl.textContent = cache.schoolName;
    return done;
  }
  // Elements are parsed after this head script: apply the instant each appears.
  var obs = new MutationObserver(function () { apply(); });
  obs.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', function () { apply(); obs.disconnect(); });
  window.__cludeBrandCache = cache;
})();
