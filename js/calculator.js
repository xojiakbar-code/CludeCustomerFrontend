// Floating calculator: draggable, resizable, history (localStorage), safe evaluator (no eval)
(function () {
    if (window.__cludeCalculator) return;
    window.__cludeCalculator = true;
    var HIST_KEY = 'cludeCalcHistory';
    var expr = '';       // current expression string, e.g. "12+3*4"
    var justEvaluated = false;

    function loadHistory() {
        try { var h = JSON.parse(localStorage.getItem(HIST_KEY) || '[]'); return Array.isArray(h) ? h : []; }
        catch (e) { return []; }
    }
    function saveHistory(h) {
        try { localStorage.setItem(HIST_KEY, JSON.stringify(h.slice(0, 200))); } catch (e) {}
        try { window.dispatchEvent(new CustomEvent('clude-calc-history-changed')); } catch (e) {}
    }
    // Shared history API (tarix faqat kalkulyator ichida ko'rinadi)
    window.CludeCalcHistory = {
        list: loadHistory,
        set: function (h) { saveHistory(Array.isArray(h) ? h : []); },
        clear: function () { saveHistory([]); },
        count: function () { return loadHistory().length; }
    };

    // Safe recursive-descent evaluator: numbers, + - * / % parentheses, unary minus
    function evaluate(s) {
        var i = 0;
        function peek() { return s[i]; }
        function parseExpr() {
            var v = parseTerm();
            while (peek() === '+' || peek() === '-') { var op = s[i++]; var r = parseTerm(); v = op === '+' ? v + r : v - r; }
            return v;
        }
        function parseTerm() {
            var v = parseFactor();
            while (peek() === '*' || peek() === '/' || peek() === '%') {
                var op = s[i++]; var r = parseFactor();
                if ((op === '/' || op === '%') && r === 0) throw new Error('div0');
                v = op === '*' ? v * r : op === '/' ? v / r : v % r;
            }
            return v;
        }
        function parseFactor() {
            if (peek() === '-') { i++; return -parseFactor(); }
            if (peek() === '+') { i++; return parseFactor(); }
            if (peek() === '(') { i++; var v = parseExpr(); if (peek() !== ')') throw new Error('paren'); i++; return v; }
            var start = i, dot = false;
            while (i < s.length && (/[0-9]/.test(s[i]) || (s[i] === '.' && !dot))) { if (s[i] === '.') dot = true; i++; }
            if (start === i) throw new Error('num');
            return parseFloat(s.slice(start, i));
        }
        var result = parseExpr();
        if (i !== s.length || !isFinite(result)) throw new Error('bad');
        return Math.round(result * 1e10) / 1e10;
    }

    function pretty(s) { return s.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−'); }

    function build() {
        if (document.getElementById('calcFab')) return;
        var fab = document.createElement('button');
        fab.id = 'calcFab'; fab.className = 'calc-fab'; fab.type = 'button';
        fab.title = 'Kalkulyator'; fab.setAttribute('aria-label', 'Kalkulyator');
        fab.innerHTML = '<i class="fas fa-calculator"></i>';
        document.body.appendChild(fab);

        var win = document.createElement('div');
        win.id = 'calcWindow'; win.className = 'calc-window';
        win.innerHTML =
            '<div class="calc-header" id="calcHeader"><span class="calc-title"><i class="fas fa-calculator"></i> Kalkulyator</span>' +
            '<button type="button" id="calcHistBtn" title="Tarix"><i class="fas fa-history"></i></button>' +
            '<button type="button" id="calcMinBtn" title="Kichraytirish">−</button>' +
            '<button type="button" id="calcCloseBtn" title="Yopish">×</button></div>' +
            '<div class="calc-body">' +
            '<div class="calc-display"><div class="calc-expr" id="calcExpr"></div><div class="calc-value" id="calcValue">0</div></div>' +
            '<div class="calc-keys" id="calcKeys"></div>' +
            '<div class="calc-history" id="calcHistory"><h4>Tarix</h4>' +
            '<div class="calc-history-tools"><label class="calc-history-selectall"><input type="checkbox" id="calcHistSelectAll"> Barchasini belgilash</label></div>' +
            '<div id="calcHistoryList"></div>' +
            '<div class="calc-history-actions">' +
            '<button type="button" class="calc-hist-del" id="calcHistDeleteSelected" disabled>Belgilanganlarni o\'chirish</button>' +
            '<button type="button" class="calc-hist-del" id="calcHistDeleteAll">Barchasini o\'chirish</button>' +
            '</div></div>' +
            '</div><div class="calc-resize" id="calcResize"></div>';
        document.body.appendChild(win);

        var keys = ['C', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '(', ')', '0', '.', '='];
        // 21 keys -> last row: ( ) 0 . = needs 5 cols; use grid span for =
        var keysEl = win.querySelector('#calcKeys');
        keys.forEach(function (k) {
            var b = document.createElement('button');
            b.type = 'button'; b.textContent = k; b.dataset.key = k;
            if ('÷×−+%'.indexOf(k) >= 0) b.className = 'calc-op';
            if (k === '=') { b.className = 'calc-eq'; }
            b.addEventListener('click', function () { press(k); });
            keysEl.appendChild(b);
        });
        // make '=' span last column nicely: grid is 4 cols, 21 items -> last row has 1; span it
        var eqBtn = keysEl.lastChild; eqBtn.style.gridColumn = 'span 4';

        function render() {
            win.querySelector('#calcExpr').textContent = pretty(expr);
            var val = '0';
            if (expr) {
                try { val = String(evaluate(expr)); }
                catch (e) { val = pretty(expr); }
            }
            win.querySelector('#calcValue').textContent = val;
        }
        function updateHistoryButtons() {
            var h = loadHistory();
            var checked = win.querySelectorAll('.calc-history-check:checked').length;
            var delSel = win.querySelector('#calcHistDeleteSelected');
            var delAll = win.querySelector('#calcHistDeleteAll');
            var all = win.querySelector('#calcHistSelectAll');
            if (delSel) delSel.disabled = checked === 0;
            if (delAll) delAll.disabled = h.length === 0;
            if (all) { all.disabled = h.length === 0; all.checked = h.length > 0 && checked === h.length; }
        }
        function renderHistory() {
            var list = win.querySelector('#calcHistoryList');
            var h = loadHistory();
            list.innerHTML = h.length ? '' : '<div class="calc-history-empty">Tarix bo\'sh</div>';
            h.forEach(function (item, idx) {
                var d = document.createElement('div');
                d.className = 'calc-history-item';
                var cb = document.createElement('input');
                cb.type = 'checkbox'; cb.className = 'calc-history-check'; cb.dataset.index = idx;
                cb.title = 'Belgilash';
                cb.addEventListener('click', function (e) { e.stopPropagation(); });
                cb.addEventListener('change', updateHistoryButtons);
                var span = document.createElement('span');
                span.className = 'calc-history-text';
                span.textContent = pretty(item.expr) + ' = ' + item.result;
                d.appendChild(cb); d.appendChild(span);
                d.title = 'Bosilsa natija olinadi';
                d.addEventListener('click', function () { expr = String(item.result); justEvaluated = false; render(); });
                list.appendChild(d);
            });
            updateHistoryButtons();
        }
        function press(k) {
            if (k === 'C') { expr = ''; justEvaluated = false; }
            else if (k === '⌫') { expr = expr.slice(0, -1); justEvaluated = false; }
            else if (k === '=') {
                if (!expr) return;
                try {
                    var r = evaluate(expr);
                    var h = loadHistory(); h.unshift({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 8), expr: expr, result: r, at: Date.now() }); saveHistory(h);
                    expr = String(r); justEvaluated = true; renderHistory();
                } catch (e) {
                    win.querySelector('#calcValue').textContent = 'Xato';
                    return;
                }
            } else {
                var map = { '÷': '/', '×': '*', '−': '-' };
                var ch = map[k] || k;
                if (justEvaluated && /[0-9.(]/.test(ch)) expr = '';
                justEvaluated = false;
                if (expr.length < 80) expr += ch;
            }
            render();
        }

        // --- Window position/size: always fully inside the viewport ---
        var STATE_KEY = 'cludeCalcWindow';
        var MIN_W = 220, MIN_H = 320, EDGE = 8;
        var state = null;
        try { state = JSON.parse(localStorage.getItem(STATE_KEY) || 'null'); } catch (e) { state = null; }
        if (!state || typeof state !== 'object') state = null;

        function applyScale() {
            var h = win.classList.contains('minimized') ? 460 : state.height;
            var u = Math.min(state.width / 320, h / 460);
            u = Math.max(0.55, Math.min(1.45, u));
            win.style.setProperty('--calc-u', u.toFixed(3));
        }
        function clampState() {
            var vw = window.innerWidth, vh = window.innerHeight;
            var maxW = Math.max(160, vw - EDGE * 2), maxH = Math.max(200, vh - EDGE * 2);
            state.width = Math.min(Math.max(Math.min(MIN_W, maxW), state.width || 320), maxW);
            state.height = Math.min(Math.max(Math.min(MIN_H, maxH), state.height || 480), maxH);
            var effH = win.classList.contains('minimized')
                ? (win.querySelector('#calcHeader').offsetHeight || 52)
                : state.height;
            state.left = Math.min(Math.max(EDGE, state.left == null ? vw - state.width - 22 : state.left), Math.max(EDGE, vw - state.width - EDGE));
            state.top = Math.min(Math.max(EDGE, state.top == null ? vh - effH - 90 : state.top), Math.max(EDGE, vh - effH - EDGE));
            win.style.left = state.left + 'px'; win.style.top = state.top + 'px';
            win.style.right = 'auto'; win.style.bottom = 'auto';
            win.style.width = state.width + 'px';
            if (!win.classList.contains('minimized')) win.style.height = state.height + 'px';
            applyScale();
        }
        function saveState() { try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (e) {} }
        function ensureState() {
            if (!state) {
                var vw = window.innerWidth, vh = window.innerHeight;
                var w = Math.min(320, Math.max(160, vw - EDGE * 2));
                var h = Math.min(480, Math.max(200, vh - EDGE * 2));
                state = { width: w, height: h, left: vw - w - 22, top: vh - h - 90 };
            }
            clampState(); // also repairs any offscreen saved position/size
            saveState();  // oxirgi joy/o'lcham har ochilganda ham saqlanib qoladi
        }

        // --- Dumaloq tugma (icon): bosib turib sudrash, joyi saqlanadi ---
        var FAB_KEY = 'cludeCalcFab';
        var fabState = null;
        try { fabState = JSON.parse(localStorage.getItem(FAB_KEY) || 'null'); } catch (e) { fabState = null; }
        function clampFab() {
            if (!fabState || typeof fabState.left !== 'number' || typeof fabState.top !== 'number') return;
            var size = fab.offsetWidth || 56;
            fabState.left = Math.min(Math.max(EDGE, fabState.left), Math.max(EDGE, window.innerWidth - size - EDGE));
            fabState.top = Math.min(Math.max(EDGE, fabState.top), Math.max(EDGE, window.innerHeight - size - EDGE));
            fab.style.left = fabState.left + 'px'; fab.style.top = fabState.top + 'px';
            fab.style.right = 'auto'; fab.style.bottom = 'auto';
        }
        function saveFab() { try { localStorage.setItem(FAB_KEY, JSON.stringify(fabState)); } catch (e) {} }
        clampFab();
        var fabDragged = false;
        fab.addEventListener('pointerdown', function (e) {
            var rect = fab.getBoundingClientRect();
            var startX = e.clientX, startY = e.clientY;
            var dx = e.clientX - rect.left, dy = e.clientY - rect.top;
            fabDragged = false;
            function move(ev) {
                if (!fabDragged && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return;
                fabDragged = true;
                fab.classList.add('dragging');
                fabState = { left: ev.clientX - dx, top: ev.clientY - dy };
                clampFab();
            }
            function up() {
                document.removeEventListener('pointermove', move);
                document.removeEventListener('pointerup', up);
                document.removeEventListener('pointercancel', up);
                fab.classList.remove('dragging');
                if (fabDragged) { clampFab(); saveFab(); } // qo'yib yuborilgan joyda qotadi
            }
            document.addEventListener('pointermove', move);
            document.addEventListener('pointerup', up);
            document.addEventListener('pointercancel', up);
        });

        fab.addEventListener('click', function () {
            if (fabDragged) { fabDragged = false; return; } // sudragandan keyin ochilmaydi
            win.classList.toggle('open');
            if (win.classList.contains('open')) { win.classList.remove('minimized'); ensureState(); render(); renderHistory(); }
        });
        win.querySelector('#calcCloseBtn').addEventListener('click', function () {
            if (state) { clampState(); saveState(); } // oxirgi joy saqlanadi
            win.classList.remove('open');
        });
        win.querySelector('#calcMinBtn').addEventListener('click', function () {
            win.classList.toggle('minimized');
            if (state) { clampState(); saveState(); }
        });
        win.querySelector('#calcHistBtn').addEventListener('click', function () {
            win.querySelector('#calcHistory').classList.toggle('show'); renderHistory();
        });
        win.querySelector('#calcHistSelectAll').addEventListener('change', function (e) {
            win.querySelectorAll('.calc-history-check').forEach(function (c) { c.checked = e.target.checked; });
            updateHistoryButtons();
        });
        win.querySelector('#calcHistDeleteSelected').addEventListener('click', function () {
            var idx = {};
            win.querySelectorAll('.calc-history-check:checked').forEach(function (c) { idx[Number(c.dataset.index)] = true; });
            if (!Object.keys(idx).length) return;
            saveHistory(loadHistory().filter(function (_, i) { return !idx[i]; }));
            renderHistory();
        });
        win.querySelector('#calcHistDeleteAll').addEventListener('click', function () {
            if (!loadHistory().length) return;
            if (typeof window.appConfirm === 'function') {
                window.appConfirm('Kalkulyator tarixining barchasi o\'chirilsinmi?').then(function (ok) {
                    if (ok) { saveHistory([]); renderHistory(); }
                });
            } else { saveHistory([]); renderHistory(); }
        });
        window.addEventListener('clude-calc-history-changed', renderHistory);
        window.addEventListener('resize', function () {
            if (fabState) { clampFab(); saveFab(); }
            if (state) { clampState(); saveState(); }
        });

        document.addEventListener('keydown', function (e) {
            if (!win.classList.contains('open') || win.classList.contains('minimized')) return;
            var t = e.target;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
            if (/^[0-9.+\-*/%()]$/.test(e.key)) { press(e.key === '*' ? '×' : e.key === '/' ? '÷' : e.key === '-' ? '−' : e.key); e.preventDefault(); }
            else if (e.key === 'Enter' || e.key === '=') { press('='); e.preventDefault(); }
            else if (e.key === 'Backspace') { press('⌫'); e.preventDefault(); }
            else if (e.key === 'Escape') { win.classList.remove('open'); }
        });

        // Drag by header (mouse + touch via pointer events); whole window stays on screen
        var header = win.querySelector('#calcHeader');
        header.addEventListener('pointerdown', function (e) {
            if (e.target.closest('button')) return;
            ensureState();
            var dx = e.clientX - state.left, dy = e.clientY - state.top;
            function move(ev) {
                state.left = ev.clientX - dx; state.top = ev.clientY - dy;
                clampState();
            }
            function up() { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); clampState(); saveState(); }
            document.addEventListener('pointermove', move);
            document.addEventListener('pointerup', up);
            document.addEventListener('pointercancel', up);
            e.preventDefault();
        });
        // Resize by corner handle; contents scale via --calc-u (applyScale in clampState)
        var handle = win.querySelector('#calcResize');
        handle.addEventListener('pointerdown', function (e) {
            ensureState();
            var startX = e.clientX, startY = e.clientY, startW = state.width, startH = state.height;
            function move(ev) {
                state.width = Math.min(startW + (ev.clientX - startX), window.innerWidth - state.left - EDGE);
                state.height = Math.min(startH + (ev.clientY - startY), window.innerHeight - state.top - EDGE);
                clampState();
            }
            function up() { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); clampState(); saveState(); }
            document.addEventListener('pointermove', move);
            document.addEventListener('pointerup', up);
            document.addEventListener('pointercancel', up);
            e.preventDefault(); e.stopPropagation();
        });
        render();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
    else build();
})();
