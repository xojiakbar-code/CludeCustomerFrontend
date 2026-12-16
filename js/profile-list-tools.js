// Profil To'lovlar/Qarzlar toolbar: nechta ko'rsatilsin + qidiruv
// (Ctrl+1 = To'lovlar qidiruvi, Ctrl+2 = Qarzlar qidiruvi, Esc = blur)
// Sarlavha bosilsa karta ochiladi/yopiladi (holat sahifa bo'yicha saqlanadi)
(function () {
    var state = {}; // key -> {q, limit}

    function norm(s) {
        return String(s == null ? '' : s).toLowerCase()
            .replace(/['’`]/g, '')
            .replace(/\s+/g, '');
    }
    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function getState(key) {
        if (!state[key]) state[key] = { q: '', limit: '10' };
        return state[key];
    }

    function shortcutFor(key) {
        return /debt/i.test(key || '') ? 'Ctrl + 2' : 'Ctrl + 1';
    }

    function toolbar(key, placeholder) {
        var st = getState(key);
        var opts = ['10', '25', '40', '65', '80', 'all'].map(function (v) {
            var label = v === 'all' ? 'Barchasi' : v;
            return '<option value="' + v + '"' + (st.limit === v ? ' selected' : '') + '>' + label + '</option>';
        }).join('');
        return '<div class="plt-toolbar" data-plt-key="' + esc(key) + '">' +
            '<label>Nechta ko\'rsatilsin:</label>' +
            '<select class="plt-limit" aria-label="Nechta ko\'rsatilsin">' + opts + '</select>' +
            '<div class="plt-search-wrap">' +
                '<i class="fas fa-search plt-search-icon"></i>' +
                '<input type="search" class="plt-search" placeholder="' + esc(placeholder) + '" value="' + esc(st.q) + '" autocomplete="off" />' +
                '<span class="plt-kbd">' + shortcutFor(key) + '</span>' +
            '</div></div>';
    }

    function apply(bar) {
        var key = bar.getAttribute('data-plt-key');
        var st = getState(key);
        var section = bar.closest('#paymentsSection, #debtsSection') || bar.parentElement;
        if (!section) return;
        var rows = section.querySelectorAll('.payment-item-full, .debt-item-row');
        var q = norm(st.q);
        var limit = st.limit === 'all' ? Infinity : (parseInt(st.limit, 10) || 10);
        var shown = 0;
        rows.forEach(function (row) {
            var text = norm(row.getAttribute('data-search') || row.textContent);
            var match = !q || text.indexOf(q) !== -1;
            var visible = match && shown < limit;
            if (visible) shown++;
            row.classList.toggle('plt-hidden', !visible);
        });
        var noRes = section.querySelector('.plt-no-results');
        if (!noRes) {
            noRes = document.createElement('div');
            noRes.className = 'plt-no-results';
            noRes.textContent = 'Hech narsa topilmadi';
            var list = section.querySelector('.payments-list, .debts-list');
            if (list && list.parentNode) list.parentNode.insertBefore(noRes, list.nextSibling);
            else section.appendChild(noRes);
        }
        noRes.style.display = (rows.length > 0 && shown === 0) ? 'block' : 'none';
    }

    // --- Karta ochish/yopish (sarlavha bosilsa) ---
    function storageKey(section) {
        return 'plt-collapsed:' + location.pathname + ':' + section.id;
    }
    function isCollapsed(section) {
        try { return localStorage.getItem(storageKey(section)) === '1'; } catch (e) { return false; }
    }
    function setCollapsed(section, collapsed, save) {
        section.classList.toggle('plt-collapsed', !!collapsed);
        var btn = section.querySelector('.plt-chevron');
        if (btn) btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        if (save) {
            try { localStorage.setItem(storageKey(section), collapsed ? '1' : '0'); } catch (e) {}
        }
    }
    function headerOf(section) {
        return section.querySelector(':scope > .payments-header, :scope > .section-title, :scope > .debts-section-header');
    }
    function decorate(section) {
        if (!section) return;
        var header = headerOf(section);
        if (!header) return;
        header.classList.add('plt-card-header');
        if (!header.querySelector('.plt-chevron')) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'plt-chevron';
            btn.setAttribute('aria-label', 'Ochish / yopish');
            btn.innerHTML = '<i class="fas fa-chevron-down"></i>';
            header.appendChild(btn);
        }
        if (!header.dataset.pltToggleBound) {
            header.dataset.pltToggleBound = '1';
            header.addEventListener('click', function (e) {
                // Sarlavhadagi boshqa tugmalar (masalan "To'lov qilish") o'z ishini qiladi
                if (e.target.closest('button:not(.plt-chevron), a, input, select')) return;
                setCollapsed(section, !section.classList.contains('plt-collapsed'), true);
            });
        }
        setCollapsed(section, isCollapsed(section), false);
    }
    function decorateAll(root) {
        root = root || document;
        if (root.id === 'paymentsSection' || root.id === 'debtsSection') decorate(root);
        root.querySelectorAll('#paymentsSection, #debtsSection').forEach(decorate);
        // Dinamik qayta chizishda (innerHTML almashganda) chevron qayta qo'yiladi
        if (!document.body || document.body.dataset.pltObserved) return;
        document.body.dataset.pltObserved = '1';
        var pending = false;
        new MutationObserver(function () {
            if (pending) return;
            pending = true;
            setTimeout(function () {
                pending = false;
                document.querySelectorAll('#paymentsSection, #debtsSection').forEach(function (sec) {
                    var h = headerOf(sec);
                    if (h && !h.querySelector('.plt-chevron')) decorate(sec);
                    else if (h && !h.classList.contains('plt-card-header')) decorate(sec);
                });
            }, 30);
        }).observe(document.body, { childList: true, subtree: true });
    }

    function init(root) {
        decorateAll(root);
        (root || document).querySelectorAll('.plt-toolbar').forEach(function (bar) {
            var key = bar.getAttribute('data-plt-key');
            var st = getState(key);
            var select = bar.querySelector('.plt-limit');
            var input = bar.querySelector('.plt-search');
            var kbd = bar.querySelector('.plt-kbd');
            if (kbd) kbd.textContent = shortcutFor(key);
            if (select && select.value !== st.limit) select.value = st.limit;
            if (input && input.value !== st.q) input.value = st.q;
            if (!bar.dataset.pltBound) {
                bar.dataset.pltBound = '1';
                if (select) select.addEventListener('change', function () { st.limit = select.value; apply(bar); });
                if (input) {
                    input.addEventListener('input', function () { st.q = input.value; apply(bar); });
                    input.addEventListener('keydown', function (e) {
                        if (e.key === 'Escape') { e.preventDefault(); input.blur(); }
                    });
                }
            }
            apply(bar);
        });
    }

    document.addEventListener('keydown', function (e) {
        if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
        var sectionId = e.key === '1' ? 'paymentsSection' : (e.key === '2' ? 'debtsSection' : null);
        if (!sectionId) return;
        var section = document.getElementById(sectionId);
        var input = section && section.querySelector('.plt-search');
        if (!input) return;
        e.preventDefault();
        if (section.classList.contains('plt-collapsed')) setCollapsed(section, false, true);
        input.focus();
        input.select();
    });
    document.addEventListener('DOMContentLoaded', function () { init(document); });

    window.ProfileListTools = { toolbar: toolbar, init: init, apply: apply, decorate: decorate, setCollapsed: setCollapsed };
})();
