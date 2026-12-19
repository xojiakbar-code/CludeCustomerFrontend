// Country selector phone input (same as Poof / parent panel): flag image +
// English country name on top, +dial | local number below, searchable list
// of all 252 countries. Usage:
//   CountryPhone.html('studentPhone', existingValue)
//   CountryPhone.init(modalEl, 'studentPhone')
//   CountryPhone.value(modalEl, 'studentPhone') -> '+998 90 123 45 67' or ''
(function () {
  var DIAL = "AD376 AE971 AF93 AG1 AI1 AL355 AM374 AO244 AQ672 AR54 AS1 AT43 AU61 AW297 AX358 AZ994 BA387 BB1 BD880 BE32 BF226 BG359 BH973 BI257 BJ229 BL590 BM1 BN673 BO591 BQ599 BR55 BS1 BT975 BV47 BW267 BY375 BZ501 CA1 CC61 CD243 CF236 CG242 CH41 CI225 CK682 CL56 CM237 CN86 CO57 CR506 CU53 CV238 CW599 CX61 CY357 CZ420 DE49 DJ253 DK45 DM1 DO1 DZ213 EC593 EE372 EG20 EH212 ER291 ES34 ET251 FI358 FJ679 FK500 FM691 FO298 FR33 GA241 GB44 GD1 GE995 GF594 GG44 GH233 GI350 GL299 GM220 GN224 GP590 GQ240 GR30 GS500 GT502 GU1 GW245 GY592 HK852 HM672 HN504 HR385 HT509 HU36 ID62 IE353 IL972 IM44 IN91 IO246 IQ964 IR98 IS354 IT39 JE44 JM1 JO962 JP81 KE254 KG996 KH855 KI686 KM269 KN1 KP850 KR82 KW965 KY1 KZ7 LA856 LB961 LC1 LI423 LK94 LR231 LS266 LT370 LU352 LV371 LY218 MA212 MC377 MD373 ME382 MF590 MG261 MH692 MK389 ML223 MM95 MN976 MO853 MP1 MQ596 MR222 MS1 MT356 MU230 MV960 MW265 MX52 MY60 MZ258 NA264 NC687 NE227 NF672 NG234 NI505 NL31 NO47 NP977 NR674 NU683 NZ64 OM968 PA507 PE51 PF689 PG675 PH63 PK92 PL48 PM508 PN64 PR1 PS970 PT351 PW680 PY595 QA974 RE262 RO40 RS381 RU7 RW250 SA966 SB677 SC248 SD249 SE46 SG65 SH290 SI386 SJ47 SK421 SL232 SM378 SN221 SO252 SR597 SS211 ST239 SV503 SX1 SY963 SZ268 TC1 TD235 TF262 TG228 TH66 TJ992 TK690 TL670 TM993 TN216 TO676 TR90 TT1 TV688 TW886 TZ255 UA380 UG256 UM1 US1 UY598 UZ998 VA39 VC1 VE58 VG1 VI1 VN84 VU678 WF681 WS685 YE967 YT262 ZA27 ZM260 ZW263 XK383 AC247 TA290";
  var SEARCH = { uz: "Davlat yoki kod qidirish", ru: "Поиск страны или кода", en: "Search country or code" };
  var NONE = { uz: "Davlat topilmadi", ru: "Страна не найдена", en: "No country found" };
  var countries = null;

  function lang() {
    var x = localStorage.getItem('admin-language') || 'uz';
    return SEARCH[x] ? x : 'uz';
  }
  function esc(s) {
    return String(s || '').replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[’ʻʼ`']/g, '')
      .replace(/\s+/g, ' ').trim();
  }
  function flagImg(iso, alt) {
    var low = iso.toLowerCase();
    return '<img src="https://flagcdn.com/w80/' + low + '.png" srcset="https://flagcdn.com/w160/' + low +
      '.png 2x" alt="' + esc(alt || iso) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'">';
  }
  function build() {
    if (countries) return countries;
    var names = {};
    ['uz', 'ru', 'en'].forEach(function (l) {
      try { names[l] = new Intl.DisplayNames([l], { type: 'region' }); } catch (e) { names[l] = null; }
    });
    countries = DIAL.split(' ').map(function (x) {
      var iso = x.slice(0, 2), dial = x.slice(2), n = {};
      ['uz', 'ru', 'en'].forEach(function (l) {
        try { n[l] = (names[l] && names[l].of(iso)) || iso; } catch (e) { n[l] = iso; }
      });
      return { iso: iso, dial: dial, n: n, search: norm(iso + ' +' + dial + ' ' + dial + ' ' + n.uz + ' ' + n.ru + ' ' + n.en) };
    }).sort(function (a, b) { return a.n.en.localeCompare(b.n.en, 'en'); });
    return countries;
  }
  function byIso(iso) {
    var list = build();
    for (var i = 0; i < list.length; i++) if (list[i].iso === iso) return list[i];
    return null;
  }
  // Split a stored phone into {country, local}. Longest dial prefix wins;
  // a bare 9-digit number is treated as Uzbek local.
  function parse(value) {
    var digits = String(value || '').replace(/\D/g, '');
    var fallback = byIso(localStorage.getItem('cp-country-iso') || 'UZ') || byIso('UZ');
    if (!digits) return { country: fallback, local: '' };
    if (digits.length === 9 && digits[0] !== '0') return { country: byIso('UZ'), local: digits };
    var best = null;
    build().forEach(function (c) {
      if (digits.indexOf(c.dial) === 0 && digits.length > c.dial.length + 5) {
        if (!best || c.dial.length > best.dial.length) best = c;
      }
    });
    if (best) return { country: best, local: digits.slice(best.dial.length) };
    return { country: fallback, local: digits.replace(/^0+/, '') };
  }
  function formatLocal(c, digits) {
    digits = String(digits || '').replace(/\D/g, '').slice(0, 15);
    if (c && c.iso === 'UZ') {
      return digits.replace(/(\d{2})(\d{3})(\d{2})(\d{0,2})/, function (m, a, b, d, e) {
        return [a, b, d, e].filter(Boolean).join(' ');
      });
    }
    return digits;
  }

  function injectCss() {
    if (document.getElementById('country-phone-css')) return;
    var st = document.createElement('style');
    st.id = 'country-phone-css';
    st.textContent = [
      '.cp-box{position:relative;border:1.5px solid var(--border-color,#d1d1d6);border-radius:14px;background:var(--bg-input,#fff);color:var(--text-primary,#000);transition:border-color .15s,box-shadow .15s}',
      '.cp-box:focus-within{border-color:var(--text-primary,#000);box-shadow:0 0 0 3px rgba(127,127,127,.18)}',
      '.cp-country-btn{width:100%;min-height:48px;display:flex;align-items:center;gap:12px;padding:0 14px;border:0;background:transparent;color:inherit;font:inherit;font-size:16px;cursor:pointer;text-align:left}',
      '.cp-flag{display:inline-flex;flex:0 0 auto}.cp-flag img{width:30px;height:21px;object-fit:cover;border-radius:4px;display:block}',
      '.cp-country-name{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.cp-country-btn .fa-chevron-up,.cp-country-btn .fa-chevron-down{font-size:13px;opacity:.55;transition:transform .18s}',
      '.cp-box.open .cp-chevron{transform:rotate(180deg)}',
      '.cp-divider{height:1px;background:var(--border-color,#d1d1d6);margin:0 14px}',
      '.cp-line{display:flex;align-items:center;min-height:48px;padding:0 14px;gap:12px}',
      '.cp-dial{font-variant-numeric:tabular-nums;opacity:.85}',
      '.cp-sep{width:1px;height:26px;background:var(--border-color,#d1d1d6);flex:0 0 1px}',
      '.cp-line input{flex:1;min-width:0;border:0!important;outline:0;background:transparent!important;color:inherit;font-size:16px;padding:0;min-height:0;box-shadow:none!important}',
      '.cp-menu{position:absolute;left:-1.5px;right:-1.5px;top:56px;z-index:1200;background:var(--bg-card,#fff);color:var(--text-primary,#000);border:1px solid var(--border-color,#d1d1d6);border-radius:14px;box-shadow:0 18px 45px rgba(0,0,0,.25);overflow:hidden;display:none}',
      '.cp-box.open .cp-menu{display:block}',
      '.cp-search{display:flex;align-items:center;gap:10px;padding:11px 14px;border-bottom:1px solid var(--border-color,#e5e5ea)}',
      '.cp-search i{opacity:.5}',
      '.cp-search input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:inherit;font:inherit;font-size:15px}',
      '.cp-list{max-height:min(300px,44dvh);overflow-y:auto;overscroll-behavior:contain;padding:6px;scrollbar-width:thin}',
      '.cp-item{width:100%;display:flex;align-items:center;gap:12px;padding:9px 12px;border:0;border-radius:10px;background:transparent;color:inherit;font:inherit;font-size:15px;cursor:pointer;text-align:left}',
      '.cp-item:hover,.cp-item.active{background:var(--bg-hover,#f2f2f7)}',
      '.cp-item.selected{background:var(--btn-primary-bg,#000);color:var(--btn-primary-color,#fff)}',
      '.cp-item .cp-country-name{flex:1}',
      '.cp-code{opacity:.62;font-variant-numeric:tabular-nums}',
      '.cp-empty{padding:20px;text-align:center;opacity:.6}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function html(id, value) {
    injectCss();
    var p = parse(value);
    return '<div class="cp-box" data-cp-box="' + esc(id) + '" data-cp-iso="' + p.country.iso + '">' +
      '<button type="button" class="cp-country-btn" data-cp-btn aria-haspopup="listbox" aria-expanded="false">' +
      '<span class="cp-flag" data-cp-flag>' + flagImg(p.country.iso, p.country.n.en) + '</span>' +
      '<span class="cp-country-name" data-cp-name>' + esc(p.country.n.en) + '</span>' +
      '<i class="fas fa-chevron-up cp-chevron"></i></button>' +
      '<div class="cp-menu"><div class="cp-search"><i class="fas fa-magnifying-glass"></i>' +
      '<input type="search" data-cp-search autocomplete="off" placeholder="' + esc(SEARCH[lang()]) + '"></div>' +
      '<div class="cp-list" data-cp-list role="listbox"></div></div>' +
      '<div class="cp-divider"></div>' +
      '<div class="cp-line"><span class="cp-dial" data-cp-dial>+' + p.country.dial + '</span><span class="cp-sep"></span>' +
      '<input type="tel" id="' + esc(id) + '" data-cp-input autocomplete="tel" inputmode="tel" placeholder="' +
      (p.country.iso === 'UZ' ? '90 123 45 67' : '') + '" value="' + esc(formatLocal(p.country, p.local)) + '"></div></div>';
  }

  function box(root, id) {
    return root.querySelector('[data-cp-box="' + id + '"]');
  }

  function init(root, id) {
    var b = box(root, id);
    if (!b || b.dataset.cpReady) return;
    b.dataset.cpReady = '1';
    var btn = b.querySelector('[data-cp-btn]');
    var flag = b.querySelector('[data-cp-flag]');
    var name = b.querySelector('[data-cp-name]');
    var dialEl = b.querySelector('[data-cp-dial]');
    var input = b.querySelector('[data-cp-input]');
    var search = b.querySelector('[data-cp-search]');
    var list = b.querySelector('[data-cp-list]');
    var active = 0;

    function current() { return byIso(b.dataset.cpIso) || byIso('UZ'); }
    function apply(c, focus) {
      b.dataset.cpIso = c.iso;
      localStorage.setItem('cp-country-iso', c.iso);
      flag.innerHTML = flagImg(c.iso, c.n.en);
      name.textContent = c.n.en;
      dialEl.textContent = '+' + c.dial;
      search.placeholder = SEARCH[lang()];
      input.placeholder = c.iso === 'UZ' ? '90 123 45 67' : '';
      var local = input.value.replace(/\D/g, '');
      if (local.indexOf(c.dial) === 0 && local.length > c.dial.length + 6) local = local.slice(c.dial.length);
      input.value = formatLocal(c, local.replace(/^0+/, ''));
      if (focus) input.focus();
    }
    function render(q) {
      var needle = norm(q).replace(/^\+/, '');
      var found = !needle ? build() : build().filter(function (c) { return c.search.indexOf(needle) !== -1; });
      active = Math.max(0, Math.min(active, found.length - 1));
      if (!found.length) {
        list.innerHTML = '<div class="cp-empty">' + esc(NONE[lang()]) + '</div>';
        return found;
      }
      var frag = document.createDocumentFragment();
      found.forEach(function (c, i) {
        var item = document.createElement('button');
        item.type = 'button';
        item.className = 'cp-item' + (c.iso === b.dataset.cpIso ? ' selected' : '') + (i === active ? ' active' : '');
        item.setAttribute('role', 'option');
        item.dataset.iso = c.iso;
        item.innerHTML = '<span class="cp-flag">' + flagImg(c.iso, c.n.en) + '</span>' +
          '<span class="cp-country-name">' + esc(c.n.en) + '</span><span class="cp-code">+' + c.dial + '</span>';
        item.onclick = function () { apply(c, true); close(); };
        frag.appendChild(item);
      });
      list.replaceChildren(frag);
      return found;
    }
    function open() {
      b.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      search.value = '';
      var found = render('');
      active = Math.max(0, found.findIndex(function (c) { return c.iso === b.dataset.cpIso; }));
      render('');
      setTimeout(function () {
        search.focus();
        var sel = list.querySelector('.selected');
        if (sel) sel.scrollIntoView({ block: 'center' });
      }, 0);
    }
    function close() {
      b.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }
    btn.onclick = function () { b.classList.contains('open') ? close() : open(); };
    search.addEventListener('input', function () { active = 0; render(search.value); });
    search.addEventListener('keydown', function (e) {
      var items = Array.prototype.slice.call(list.querySelectorAll('.cp-item'));
      if (e.key === 'Escape') { close(); btn.focus(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!items.length) return;
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach(function (x, i) { x.classList.toggle('active', i === active); });
        items[active].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (items[active]) items[active].click();
      }
    });
    document.addEventListener('click', function (e) {
      if (!b.contains(e.target)) close();
    });
    input.addEventListener('input', function () {
      var c = current();
      var local = input.value.replace(/\D/g, '');
      if (local.indexOf(c.dial) === 0 && local.length > c.dial.length + 6) local = local.slice(c.dial.length);
      input.value = formatLocal(c, local.replace(/^0+/, ''));
    });
  }

  // Full international number, e.g. '+998 90 123 45 67'; '' when empty.
  function value(root, id) {
    var b = box(root, id);
    if (!b) {
      var plain = root.querySelector('#' + id);
      return plain ? plain.value.trim() : '';
    }
    var c = byIso(b.dataset.cpIso) || byIso('UZ');
    var local = b.querySelector('[data-cp-input]').value.replace(/\D/g, '').replace(/^0+/, '');
    if (!local) return '';
    return '+' + c.dial + ' ' + formatLocal(c, local);
  }

  window.CountryPhone = { html: html, init: init, value: value };
})();
