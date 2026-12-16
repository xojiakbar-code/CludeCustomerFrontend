// ============================================================
// XARITA — OSM (Leaflet) + OSRM piyoda yo'llar
// Markaz + radius serverda (telegramsettings.mapCenter), yo'llar keshi ham.
// ============================================================
(function () {
    'use strict';
    var DEFAULT_CENTER = [40.7821, 72.3442]; // Andijon
    var map, centerMarker, radiusCircle;
    var osmLayer, satLayer, labelLayer, layerMode = 'map';
    try { layerMode = localStorage.getItem('cludeMapLayer') === 'satellite' ? 'satellite' : 'map'; } catch (e) {}
    var center = null;          // {lat,lng,radius,address}
    var teachers = [];
    var routes = {};            // teacherId -> route cache
    var routeLayers = {};       // teacherId -> polyline
    var teacherMarkers = {};
    var pickTeacherId = null;   // uy belgilash rejimi
    var dirty = false;

    function esc(s) {
        return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function status(msg) { var el = document.getElementById('mapStatus'); if (el) el.textContent = msg || ''; }
    function teacherName(t) { return t.fullName || t.fullname || t.name || "O'qituvchi"; }
    function teacherLoc(t) {
        var l = t.location;
        if (typeof l === 'string') { try { l = JSON.parse(l); } catch (e) { l = null; } }
        if (!l) return null;
        var lat = parseFloat(l.latitude != null ? l.latitude : l.lat);
        var lng = parseFloat(l.longitude != null ? l.longitude : l.lng);
        if (!isFinite(lat) || !isFinite(lng) || (lat === 0 && lng === 0)) return null;
        return { lat: lat, lng: lng };
    }
    function fmtDist(m) {
        if (!m && m !== 0) return '';
        return m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m) + ' m';
    }
    function fmtDur(s) {
        if (!s && s !== 0) return '';
        var min = Math.round(s / 60);
        return min >= 60 ? Math.floor(min / 60) + ' soat ' + (min % 60) + ' daqiqa' : min + ' daqiqa';
    }
    var COLORS = ['#0a84ff', '#34c759', '#ff9500', '#ff3b30', '#5e5ce6', '#00c7be', '#ff6482', '#64d2ff'];

    function initMap() {
        map = L.map('map').setView(center ? [center.lat, center.lng] : DEFAULT_CENTER, center ? 14 : 12);
        osmLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        });
        satLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 19,
            attribution: 'Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics'
        });
        labelLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png', {
            maxZoom: 19, subdomains: 'abcd',
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        });
        applyLayer(layerMode);
        map.on('click', function (e) {
            if (pickTeacherId) { setTeacherHome(pickTeacherId, e.latlng.lat, e.latlng.lng); return; }
            setCenter(e.latlng.lat, e.latlng.lng, '');
        });
    }

    function applyLayer(mode) {
        layerMode = mode === 'satellite' ? 'satellite' : 'map';
        try { localStorage.setItem('cludeMapLayer', layerMode); } catch (e) {}
        if (layerMode === 'satellite') {
            if (map.hasLayer(osmLayer)) map.removeLayer(osmLayer);
            satLayer.addTo(map); labelLayer.addTo(map);
        } else {
            if (map.hasLayer(satLayer)) map.removeLayer(satLayer);
            if (map.hasLayer(labelLayer)) map.removeLayer(labelLayer);
            osmLayer.addTo(map);
        }
        var mb = document.getElementById('layerMapBtn'), sb = document.getElementById('layerSatBtn');
        if (mb) mb.classList.toggle('active', layerMode === 'map');
        if (sb) sb.classList.toggle('active', layerMode === 'satellite');
    }

    function centerIcon() {
        return L.divIcon({ className: '', html: '<div class="center-pin"><i class="fas fa-school"></i></div>', iconSize: [30, 30], iconAnchor: [15, 30] });
    }
    function teacherIcon() {
        return L.divIcon({ className: '', html: '<div class="teacher-pin"><i class="fas fa-house"></i></div>', iconSize: [24, 24], iconAnchor: [12, 24] });
    }

    function drawCenter() {
        if (!center) return;
        if (!centerMarker) {
            centerMarker = L.marker([center.lat, center.lng], { draggable: true, icon: centerIcon() }).addTo(map);
            centerMarker.on('dragend', function () {
                var p = centerMarker.getLatLng();
                setCenter(p.lat, p.lng, '');
            });
        } else centerMarker.setLatLng([center.lat, center.lng]);
        centerMarker.bindPopup('<b>' + esc("O'quv markaz") + '</b>' + (center.address ? '<br>' + esc(center.address) : ''));
        if (!radiusCircle) {
            radiusCircle = L.circle([center.lat, center.lng], { radius: center.radius, color: '#0a84ff', weight: 2, fillColor: '#0a84ff', fillOpacity: 0.12 }).addTo(map);
        } else { radiusCircle.setLatLng([center.lat, center.lng]); radiusCircle.setRadius(center.radius); }
        document.getElementById('radiusRange').value = Math.min(10000, Math.max(50, center.radius));
        document.getElementById('radiusInput').value = center.radius;
    }

    function setCenter(lat, lng, address) {
        var radius = center ? center.radius : (parseInt(document.getElementById('radiusInput').value, 10) || 1000);
        center = { lat: lat, lng: lng, radius: radius, address: address || (center && center.address) || '' };
        dirty = true;
        drawCenter();
        status("Markaz belgilandi — saqlashni bosing");
    }

    // OSRM piyoda marshrut: yo'llar bo'ylab aniq geometriya
    async function fetchRoute(from, to) {
        var url = 'https://router.project-osrm.org/route/v1/foot/' +
            from.lng + ',' + from.lat + ';' + to.lng + ',' + to.lat +
            '?overview=full&geometries=geojson';
        var res = await fetch(url);
        if (!res.ok) throw new Error('OSRM ' + res.status);
        var data = await res.json();
        if (!data.routes || !data.routes[0]) throw new Error('Yo\'l topilmadi');
        var r = data.routes[0];
        return {
            geometry: r.geometry.coordinates.map(function (c) { return [c[1], c[0]]; }),
            distance: r.distance, duration: r.duration, fallback: false
        };
    }

    function routeValid(r, from) {
        return r && center && Math.abs(r.fromLat - from.lat) < 1e-6 && Math.abs(r.fromLng - from.lng) < 1e-6 &&
            Math.abs(r.toLat - center.lat) < 1e-6 && Math.abs(r.toLng - center.lng) < 1e-6 &&
            Array.isArray(r.geometry) && r.geometry.length > 1;
    }

    async function drawRoutes(fit) {
        Object.values(routeLayers).forEach(function (l) { map.removeLayer(l); });
        Object.values(teacherMarkers).forEach(function (m) { map.removeLayer(m); });
        routeLayers = {}; teacherMarkers = {};
        if (!center) { renderTeacherList(); return; }
        var bounds = [[center.lat, center.lng]];
        for (var i = 0; i < teachers.length; i++) {
            var t = teachers[i], loc = teacherLoc(t);
            if (!loc) continue;
            bounds.push([loc.lat, loc.lng]);
            var marker = L.marker([loc.lat, loc.lng], { icon: teacherIcon() }).addTo(map);
            teacherMarkers[t.id] = marker;
            var route = routes[t.id];
            if (!routeValid(route, loc)) {
                try {
                    var fresh = await fetchRoute(loc, center);
                    route = Object.assign({ fromLat: loc.lat, fromLng: loc.lng, toLat: center.lat, toLng: center.lng }, fresh);
                } catch (e) {
                    route = { fromLat: loc.lat, fromLng: loc.lng, toLat: center.lat, toLng: center.lng,
                        geometry: [[loc.lat, loc.lng], [center.lat, center.lng]], distance: 0, duration: 0, fallback: true };
                }
                routes[t.id] = route;
            }
            var color = COLORS[i % COLORS.length];
            var line = L.polyline(route.geometry, {
                color: color, weight: 4, opacity: 0.85,
                dashArray: route.fallback ? '6 8' : null
            }).addTo(map);
            routeLayers[t.id] = line;
            var popup = '<b>' + esc(teacherName(t)) + '</b>' +
                (route.fallback ? '<br>' + esc("Yo'l topilmadi — to'g'ri chiziq") :
                    '<br>' + fmtDist(route.distance) + ' · ' + fmtDur(route.duration));
            marker.bindPopup(popup);
            line.bindPopup(popup);
        }
        renderTeacherList();
        if (fit && bounds.length > 1) map.fitBounds(bounds, { padding: [40, 40] });
    }

    function renderTeacherList() {
        var el = document.getElementById('teacherList');
        if (!teachers.length) { el.innerHTML = '<p class="map-hint">' + esc("O'qituvchilar yo'q") + '</p>'; return; }
        el.innerHTML = teachers.map(function (t) {
            var loc = teacherLoc(t), r = routes[t.id];
            var meta = loc
                ? (r && !r.fallback ? fmtDist(r.distance) + ' · ' + fmtDur(r.duration) : esc('Joyi belgilangan'))
                : esc('Uy joyi belgilanmagan');
            return '<div class="teacher-row"><span class="t-name">' + esc(teacherName(t)) + '</span>' +
                '<span class="t-meta">' + meta + '</span>' +
                '<button type="button" data-pick="' + esc(t.id) + '" class="' + (pickTeacherId === t.id ? 'active' : '') + '">' +
                (loc ? esc("O'zgartirish") : esc('Belgilash')) + '</button></div>';
        }).join('');
        el.querySelectorAll('[data-pick]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                pickTeacherId = pickTeacherId === btn.dataset.pick ? null : btn.dataset.pick;
                if (pickTeacherId) status("Xaritada o'qituvchi uyini bosing");
                renderTeacherList();
            });
        });
    }

    async function setTeacherHome(id, lat, lng) {
        pickTeacherId = null;
        status('Saqlanyapti...');
        try {
            var res = await API.updateTeacherLocation(id, { latitude: lat, longitude: lng, radius: 100 });
            if (!res || !res.success) throw new Error((res && res.message) || 'Xato');
            var t = teachers.find(function (x) { return String(x.id) === String(id); });
            if (t) t.location = { latitude: lat, longitude: lng, radius: 100 };
            delete routes[id];
            await drawRoutes(false);
            status("O'qituvchi uyi saqlandi — markazni saqlashni unutmang");
            dirty = true;
        } catch (e) { status('Xato: ' + e.message); renderTeacherList(); }
    }

    async function save() {
        if (!center) { status('Avval xaritada markaz joyini belgilang'); return; }
        var btn = document.getElementById('saveMapBtn');
        btn.disabled = true;
        status("Yo'llar chizilyapti...");
        try {
            await drawRoutes(false); // yangi markazga yo'llarni qayta hisoblash
            var res = await API.saveMapCenter({
                lat: center.lat, lng: center.lng, radius: center.radius,
                address: center.address || '', routes: routes
            });
            if (!res || !res.success) throw new Error((res && res.message) || 'Xato');
            dirty = false;
            status('Saqlandi');
        } catch (e) { status('Xato: ' + e.message); }
        btn.disabled = false;
    }

    async function searchAddress() {
        var q = document.getElementById('addressSearch').value.trim();
        if (!q) return;
        status('Qidirilyapti...');
        try {
            var lang = localStorage.getItem('admin-language') || 'uz';
            var res = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=' +
                encodeURIComponent(lang) + '&q=' + encodeURIComponent(q));
            var data = await res.json();
            if (!data.length) { status('Manzil topilmadi'); return; }
            var lat = parseFloat(data[0].lat), lng = parseFloat(data[0].lon);
            map.flyTo([lat, lng], 16);
            setCenter(lat, lng, data[0].display_name || q);
        } catch (e) { status('Qidiruv xatosi'); }
    }

    function bindRadius() {
        var range = document.getElementById('radiusRange'), input = document.getElementById('radiusInput');
        function apply(v, fromRange) {
            v = Math.max(10, Math.min(50000, parseInt(v, 10) || 1000));
            if (fromRange) input.value = v; else range.value = Math.min(10000, Math.max(50, v));
            if (center) { center.radius = v; dirty = true; drawCenter(); }
        }
        range.addEventListener('input', function () { apply(range.value, true); });
        input.addEventListener('input', function () { apply(input.value, false); });
    }

    document.addEventListener('DOMContentLoaded', async function () {
        var token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        if (!token) { window.location.href = 'index.html'; return; }
        var user = window.Auth && Auth.getUser();
        if (user) {
            var n = document.getElementById('userName'), i = document.getElementById('userInitial');
            if (n) n.textContent = user.fullName || 'Admin';
            if (i) i.textContent = Auth.getUserInitial();
        }
        initMap();
        bindRadius();
        document.getElementById('saveMapBtn').addEventListener('click', save);
        document.getElementById('layerMapBtn').addEventListener('click', function () { applyLayer('map'); });
        document.getElementById('layerSatBtn').addEventListener('click', function () { applyLayer('satellite'); });
        document.getElementById('addressSearchBtn').addEventListener('click', searchAddress);
        document.getElementById('addressSearch').addEventListener('keydown', function (e) {
            if (e.key === 'Enter') { e.preventDefault(); searchAddress(); }
        });
        try {
            var results = await Promise.all([API.getMapCenter(), API.getTeachers()]);
            var mc = results[0] && results[0].mapCenter;
            if (mc && isFinite(parseFloat(mc.lat))) {
                center = { lat: parseFloat(mc.lat), lng: parseFloat(mc.lng), radius: parseInt(mc.radius, 10) || 1000, address: mc.address || '' };
                routes = mc.routes || {};
                map.setView([center.lat, center.lng], 14);
                drawCenter();
            }
            teachers = (results[1] && results[1].data) || [];
            await drawRoutes(true);
            if (!center) status('Xaritani bosib o\'quv markaz joyini belgilang');
        } catch (e) {
            status('Yuklash xatosi: ' + e.message);
            renderTeacherList();
        }
        setTimeout(function () { map.invalidateSize(); }, 300);
    });
})();
