// Profil To'lovlar/Qarzlar toolbar: nechta ko'rsatilsin + qidiruv (Ctrl+K, Esc)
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
                '<span class="plt-kbd">Ctrl + K</span>' +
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

    function init(root) {
        (root || document).querySelectorAll('.plt-toolbar').forEach(function (bar) {
            var key = bar.getAttribute('data-plt-key');
            var st = getState(key);
            var select = bar.querySelector('.plt-limit');
            var input = bar.querySelector('.plt-search');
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
        if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
            var first = document.querySelector('#paymentsSection .plt-search') || document.querySelector('.plt-search');
            if (first) { e.preventDefault(); first.focus(); first.select(); }
        }
    });
    document.addEventListener('DOMContentLoaded', function () { init(document); });

    window.ProfileListTools = { toolbar: toolbar, init: init, apply: apply };
})();
