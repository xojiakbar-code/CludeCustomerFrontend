// XARITA — OSM/Sputnik + OSRM piyoda yo'llar (o'qituvchi/xodim/o'quvchi)
(function () {
    'use strict';
    var DEFAULT_CENTER = [40.7821, 72.3442];
    var map, centerMarker, radiusCircle, osmLayer, satLayer, labelLayer, layerMode = 'map';
    try { layerMode = localStorage.getItem('cludeMapLayer') === 'satellite' ? 'satellite' : 'map'; } catch (e) {}
    var center = null, people = [], routes = {}, routeLayers = {}, markers = {};
    var pickKey = null, filter = 'all', dirty = false, soloKey = null, gpsCircle = null;
    var ROLES = {
        teacher: { label: "O'qituvchi", plural: "O'qituvchilar", color: '#34c759', icon: 'fa-chalkboard-teacher', update: 'updateTeacherLocation' },
        staff: { label: 'Xodim', plural: 'Xodimlar', color: '#ff9500', icon: 'fa-user-tie', update: 'updateStaffLocation' },
        student: { label: "O'quvchi", plural: "O'quvchilar", color: '#00c7be', icon: 'fa-graduation-cap', update: 'updateStudentLocation' }
    };
    function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
    function status(m){var el=document.getElementById('mapStatus');if(el)el.textContent=m||'';}
    function pName(p){return p.fullName||p.fullname||p.name||ROLES[p.role].label;}
    function pLoc(p){var l=p.location;if(typeof l==='string'){try{l=JSON.parse(l);}catch(e){l=null;}}if(!l)return null;
        var lat=parseFloat(l.latitude!=null?l.latitude:l.lat),lng=parseFloat(l.longitude!=null?l.longitude:l.lng);
        if(!isFinite(lat)||!isFinite(lng)||(lat===0&&lng===0))return null;return{lat:lat,lng:lng};}
    function key(p){return p.role+':'+p.id;}
    function fmtDist(m){if(!m&&m!==0)return'';return m>=1000?(m/1000).toFixed(1).replace('.',',')+' km':Math.round(m)+' m';}
    function walkSec(m){return m>0?m/ (5000/3600):0;} // piyoda 5 km/soat
    function fmtDur(s){if(!s&&s!==0)return'';var min=Math.max(1,Math.round(s/60));return min>=60?Math.floor(min/60)+' soat '+(min%60)+' daqiqa':min+' daqiqa';}
    function fmtRoute(r){return fmtDist(r.distance)+' \u00b7 piyoda '+fmtDur(walkSec(r.distance));}
    function visible(p){return soloKey?key(p)===soloKey:(filter==='all'||filter===p.role);}

    var tileFallback=false, tileErrors=0, tileLoaded=false, tileWatch=null;
    function refreshMapSize(){
        if(!map)return;
        [0,120,450,1200].forEach(function(ms){setTimeout(function(){if(map)map.invalidateSize({pan:false});},ms);});
    }
    function watchTiles(){
        tileLoaded=false;tileErrors=0;clearTimeout(tileWatch);
        tileWatch=setTimeout(function(){if(!tileLoaded)fallbackTiles();},7000);
    }
    function fallbackTiles(){
        if(!map||tileFallback)return;
        tileFallback=true;
        if(layerMode==='satellite'){
            /* Esri javob bermasa qora ekran qolmasin: OSM ga o'tamiz */
            status("Sputnik yuklanmadi — xarita rejimiga o'tildi");
            tileFallback=false; /* OSM ham kelmasa CARTO zaxirasi ishlasin */
            applyLayer('map');
            return;
        }
        /* OSM plitkalari kelmasa CARTO (OSM ma'lumoti) zaxirasiga o'tamiz */
        if(map.hasLayer(osmLayer))map.removeLayer(osmLayer);
        osmLayer=L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
            {maxZoom:19,subdomains:'abcd',referrerPolicy:'strict-origin-when-cross-origin',
             attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'});
        bindTileWatch(osmLayer);
        osmLayer.addTo(map);
        refreshMapSize();
    }
    function bindTileWatch(layer){
        layer.on('tileload',function(){tileLoaded=true;clearTimeout(tileWatch);});
        layer.on('tileerror',function(){
            if(++tileErrors>=4&&!tileLoaded)fallbackTiles();
        });
    }
    function initMap(){
        map=L.map('map',{zoomControl:true}).setView(center?[center.lat,center.lng]:DEFAULT_CENTER,center?14:12);
        osmLayer=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,referrerPolicy:'strict-origin-when-cross-origin',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
        satLayer=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,maxNativeZoom:18,referrerPolicy:'strict-origin-when-cross-origin',attribution:'Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics'});
        labelLayer=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,maxNativeZoom:15,referrerPolicy:'strict-origin-when-cross-origin',attribution:'&copy; Esri'});
        bindTileWatch(osmLayer);bindTileWatch(satLayer);
        applyLayer(layerMode);
        refreshMapSize();
        if(window.ResizeObserver){
            var ro=new ResizeObserver(function(){if(map)map.invalidateSize({pan:false});});
            ro.observe(document.getElementById('map'));
        }
        window.addEventListener('resize',refreshMapSize);
        map.on('click',function(e){
            if(pickKey){var p=people.find(function(x){return key(x)===pickKey;});if(p)setHome(p,e.latlng.lat,e.latlng.lng);return;}
            setCenter(e.latlng.lat,e.latlng.lng,'');
        });
        map.on('popupopen',function(e){
            var el=e.popup.getElement();if(!el)return;
            var b=el.querySelector('[data-route]');
            if(b)b.addEventListener('click',function(){showSolo(b.dataset.route);});
        });
    }
    function applyLayer(mode){
        layerMode=mode==='satellite'?'satellite':'map';
        try{localStorage.setItem('cludeMapLayer',layerMode);}catch(e){}
        if(layerMode==='satellite'){if(map.hasLayer(osmLayer))map.removeLayer(osmLayer);satLayer.addTo(map);labelLayer.addTo(map);}
        else{if(map.hasLayer(satLayer))map.removeLayer(satLayer);if(map.hasLayer(labelLayer))map.removeLayer(labelLayer);osmLayer.addTo(map);}
        var mb=document.getElementById('layerMapBtn'),sb=document.getElementById('layerSatBtn');
        if(mb)mb.classList.toggle('active',layerMode==='map');
        if(sb)sb.classList.toggle('active',layerMode==='satellite');
        var fmb=document.getElementById('layerMapBtnFs'),fsb=document.getElementById('layerSatBtnFs');
        if(fmb)fmb.classList.toggle('active',layerMode==='map');
        if(fsb)fsb.classList.toggle('active',layerMode==='satellite');
        watchTiles();refreshMapSize();
    }
    function pinIcon(role){
        if(role==='center')return L.divIcon({className:'',html:'<div class="map-pin pin-center"><i class="fas fa-location-arrow"></i></div>',iconSize:[38,38],iconAnchor:[19,19]});
        return L.divIcon({className:'',html:'<div class="map-pin" style="background:'+ROLES[role].color+'"><i class="fas '+ROLES[role].icon+'"></i></div>',iconSize:[26,26],iconAnchor:[13,26]});
    }
    function drawCenter(){
        if(!center)return;
        if(!centerMarker){centerMarker=L.marker([center.lat,center.lng],{draggable:true,icon:pinIcon('center')}).addTo(map);
            centerMarker.on('dragend',function(){var p=centerMarker.getLatLng();setCenter(p.lat,p.lng,'');});}
        else centerMarker.setLatLng([center.lat,center.lng]);
        centerMarker.bindPopup('<b>'+esc("O'quv markaz")+'</b>'+(center.address?'<br>'+esc(center.address):''));
        if(!radiusCircle)radiusCircle=L.circle([center.lat,center.lng],{radius:center.radius,color:'#111',weight:2,fillColor:'#111',fillOpacity:0.10}).addTo(map);
        else{radiusCircle.setLatLng([center.lat,center.lng]);radiusCircle.setRadius(center.radius);}
        document.getElementById('radiusInput').value=center.radius;
    }
    function setCenter(lat,lng,address){
        var radius=center?center.radius:(parseInt(document.getElementById('radiusInput').value,10)||1000);
        center={lat:lat,lng:lng,radius:radius,address:address||(center&&center.address)||''};
        dirty=true;drawCenter();status("Markaz belgilandi — saqlanyapti...");scheduleAutoSave();
    }
    async function fetchRoute(from,to){
        var url='https://router.project-osrm.org/route/v1/foot/'+from.lng+','+from.lat+';'+to.lng+','+to.lat+'?overview=full&geometries=geojson';
        var res=await fetch(url);if(!res.ok)throw new Error('OSRM '+res.status);
        var data=await res.json();if(!data.routes||!data.routes[0])throw new Error("Yo'l topilmadi");
        var r=data.routes[0];
        return{geometry:r.geometry.coordinates.map(function(c){return[c[1],c[0]];}),distance:r.distance,duration:r.duration,fallback:false};
    }
    function routeValid(r,from){return r&&center&&Math.abs(r.fromLat-from.lat)<1e-6&&Math.abs(r.fromLng-from.lng)<1e-6&&Math.abs(r.toLat-center.lat)<1e-6&&Math.abs(r.toLng-center.lng)<1e-6&&Array.isArray(r.geometry)&&r.geometry.length>1;}
    async function drawRoutes(fit){
        Object.values(routeLayers).forEach(function(l){map.removeLayer(l);});
        Object.values(markers).forEach(function(m){map.removeLayer(m);});
        routeLayers={};markers={};
        if(!center){renderList();return;}
        var bounds=[[center.lat,center.lng]];
        for(var i=0;i<people.length;i++){
            var p=people[i];if(!visible(p))continue;
            var loc=pLoc(p);if(!loc)continue;
            bounds.push([loc.lat,loc.lng]);
            var k=key(p),route=routes[k]||routes[p.id];
            if(!routeValid(route,loc)){
                try{var fresh=await fetchRoute(loc,center);route=Object.assign({fromLat:loc.lat,fromLng:loc.lng,toLat:center.lat,toLng:center.lng},fresh);}
                catch(e){route={fromLat:loc.lat,fromLng:loc.lng,toLat:center.lat,toLng:center.lng,geometry:[[loc.lat,loc.lng],[center.lat,center.lng]],distance:0,duration:0,fallback:true};}
            }
            routes[k]=route;
            var popup='<span class="pop-role" style="background:'+ROLES[p.role].color+'">'+esc(ROLES[p.role].label)+'</span><br><b>'+esc(pName(p))+'</b>'+
                (route.fallback?'<br>'+esc("Yo'l topilmadi — to'g'ri chiziq"):'<br>'+fmtRoute(route))+
                '<br><button type="button" class="pop-route-btn" data-route="'+esc(k)+'"><i class="fas fa-location-arrow"></i>'+esc(soloKey===k?"Barchasini ko'rsatish":'Joylashuv')+'</button>';
            var marker=L.marker([loc.lat,loc.lng],{icon:pinIcon(p.role)}).addTo(map);
            marker.bindPopup(popup);markers[k]=marker;
            var line=L.polyline(route.geometry,{color:ROLES[p.role].color,weight:4,opacity:0.85,dashArray:route.fallback?'6 8':null}).addTo(map);
            line.bindPopup(popup);routeLayers[k]=line;
        }
        renderList();
        if(fit&&bounds.length>1)map.fitBounds(bounds,{padding:[40,40]});
    }
    function renderList(){
        var el=document.getElementById('peopleList');
        var list=people.filter(function(p){return filter==='all'||filter===p.role;});
        if(!list.length){el.innerHTML='<p class="map-hint">'+esc("Ro'yxat bo'sh")+'</p>';return;}
        el.innerHTML=list.map(function(p){
            var loc=pLoc(p),r=routes[key(p)];
            var meta=loc?(r&&!r.fallback?fmtRoute(r):esc('Joyi belgilangan')):esc('Uy joyi belgilanmagan');
            return '<div class="person-row"><span class="role-dot" style="background:'+ROLES[p.role].color+'"></span>'+
                '<span class="p-name">'+esc(pName(p))+'</span><span class="p-role">'+esc(ROLES[p.role].label)+'</span>'+
                '<span class="p-meta">'+meta+'</span>'+
                '<button type="button" data-pick="'+esc(key(p))+'" class="'+(pickKey===key(p)?'active':'')+'">'+(loc?esc("O'zgartirish"):esc('Belgilash'))+'</button></div>';
        }).join('');
        el.querySelectorAll('[data-pick]').forEach(function(btn){
            btn.addEventListener('click',function(){
                pickKey=pickKey===btn.dataset.pick?null:btn.dataset.pick;
                if(pickKey)status('Xaritada uyini bosing');
                renderList();
            });
        });
    }
    async function setHome(p,lat,lng){
        pickKey=null;status('Saqlanyapti...');
        try{
            var res=await API[ROLES[p.role].update](p.id,{latitude:lat,longitude:lng,radius:100});
            if(!res||!res.success)throw new Error((res&&res.message)||'Xato');
            p.location={latitude:lat,longitude:lng,radius:100};
            delete routes[key(p)];
            await drawRoutes(false);
            status('Uy joyi saqlandi');dirty=true;scheduleAutoSave();
        }catch(e){status('Xato: '+e.message);renderList();}
    }
    var autoTimer=null;
    function scheduleAutoSave(){clearTimeout(autoTimer);autoTimer=setTimeout(function(){if(dirty)save(true);},1200);}
    async function save(auto){
        if(!center){status('Avval xaritada markaz joyini belgilang');return;}
        var btn=document.getElementById('saveMapBtn');btn.disabled=true;status("Yo'llar chizilyapti...");
        try{
            var prev=filter,prevSolo=soloKey;soloKey=null;filter='all';await drawRoutes(false);filter=prev;soloKey=prevSolo;await drawRoutes(false);
            var res=await API.saveMapCenter({lat:center.lat,lng:center.lng,radius:center.radius,address:center.address||'',routes:routes});
            if(!res||!res.success)throw new Error((res&&res.message)||'Xato');
            var chk=await API.getMapCenter();var mc=chk&&chk.mapCenter;
            if(!mc||Math.abs(parseFloat(mc.lat)-center.lat)>1e-9||Math.abs(parseFloat(mc.lng)-center.lng)>1e-9||parseInt(mc.radius,10)!==center.radius)throw new Error('Saqlash tekshiruvdan o\'tmadi');
            dirty=false;status('Saqlandi');
        }catch(e){status('Xato: '+e.message);}
        btn.disabled=false;
    }
    async function searchAddress(){
        var q=document.getElementById('addressSearch').value.trim();if(!q)return;
        status('Qidirilyapti...');
        try{
            var lang=localStorage.getItem('admin-language')||'uz';
            var res=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language='+encodeURIComponent(lang)+'&q='+encodeURIComponent(q));
            var data=await res.json();
            if(!data.length){status('Manzil topilmadi');return;}
            var lat=parseFloat(data[0].lat),lng=parseFloat(data[0].lon);
            map.flyTo([lat,lng],16);setCenter(lat,lng,data[0].display_name||q);
        }catch(e){status('Qidiruv xatosi');}
    }

    function showSolo(k){
        soloKey=soloKey===k?null:k;
        drawRoutes(true).then(function(){
            if(soloKey&&markers[soloKey])markers[soloKey].openPopup();
        });
    }
    function detectGps(){
        var btn=document.getElementById('mapGpsBtn');
        if(!navigator.geolocation){status("Joylashuvni aniqlab bo'lmadi");return;}
        if(btn)btn.classList.add('loading');
        status('Joylashuv aniqlanmoqda...');
        navigator.geolocation.getCurrentPosition(function(pos){
            if(btn)btn.classList.remove('loading');
            var lat=pos.coords.latitude,lng=pos.coords.longitude;
            if(gpsCircle)map.removeLayer(gpsCircle);
            if(pos.coords.accuracy)gpsCircle=L.circle([lat,lng],{radius:pos.coords.accuracy,color:'#1a73e8',weight:1,fillColor:'#1a73e8',fillOpacity:0.12}).addTo(map);
            map.flyTo([lat,lng],16);
            setCenter(lat,lng,'');
            status('Joylashuv aniqlandi — markaz belgilandi');
            drawRoutes(false);
        },function(err){
            if(btn)btn.classList.remove('loading');
            status(err&&err.code===1?'Joylashuvga ruxsat berilmadi':"Joylashuvni aniqlab bo'lmadi");
        },{enableHighAccuracy:true,timeout:15000,maximumAge:0});
    }
    document.addEventListener('DOMContentLoaded',async function(){
        var token=localStorage.getItem('customerToken')||sessionStorage.getItem('customerToken');
        if(!token){window.location.href='index.html';return;}
        var user=window.Auth&&Auth.getUser();
        if(user){var n=document.getElementById('userName'),i=document.getElementById('userInitial');
            if(n)n.textContent=user.fullName||'Admin';if(i)i.textContent=Auth.getUserInitial();}
        initMap();
        document.getElementById('radiusInput').addEventListener('input',function(){
            var v=Math.max(10,Math.min(50000,parseInt(this.value,10)||1000));
            if(center){center.radius=v;dirty=true;drawCenter();scheduleAutoSave();}
        });
        document.getElementById('saveMapBtn').addEventListener('click',save);
        var gpsBtn=document.getElementById('mapGpsBtn');if(gpsBtn)gpsBtn.addEventListener('click',detectGps);
        document.getElementById('layerMapBtn').addEventListener('click',function(){applyLayer('map');});
        document.getElementById('layerSatBtn').addEventListener('click',function(){applyLayer('satellite');});
        document.getElementById('addressSearchBtn').addEventListener('click',searchAddress);
        document.getElementById('addressSearch').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();searchAddress();}});
        function setFilter(f){
            filter=f;soloKey=null;
            document.querySelectorAll('[data-filter]').forEach(function(b){b.classList.toggle('active',b.dataset.filter===f);});
            drawRoutes(false);
        }
        document.querySelectorAll('[data-filter]').forEach(function(btn){
            btn.addEventListener('click',function(){setFilter(btn.dataset.filter);});
        });
        var fsBtn=document.getElementById('mapFullscreenBtn'),fsExit=document.getElementById('mapFullscreenExit'),wrap=document.getElementById('mapWrap');
        function toggleFullscreen(){
            if(document.fullscreenElement){document.exitFullscreen();}
            else if(wrap&&wrap.requestFullscreen){wrap.requestFullscreen();}
        }
        if(fsBtn)fsBtn.addEventListener('click',toggleFullscreen);
        if(fsExit)fsExit.addEventListener('click',toggleFullscreen);
        document.addEventListener('fullscreenchange',function(){
            setTimeout(function(){if(map)map.invalidateSize();},120);
        });
        var lmf=document.getElementById('layerMapBtnFs'),lsf=document.getElementById('layerSatBtnFs');
        if(lmf)lmf.addEventListener('click',function(){applyLayer('map');});
        if(lsf)lsf.addEventListener('click',function(){applyLayer('satellite');});
        try{
            var results=await Promise.all([API.getMapCenter(),API.getTeachers(),API.getStaff(),API.getStudents()]);
            var mc=results[0]&&results[0].mapCenter;
            if(mc&&isFinite(parseFloat(mc.lat))){
                center={lat:parseFloat(mc.lat),lng:parseFloat(mc.lng),radius:parseInt(mc.radius,10)||1000,address:mc.address||''};
                routes=mc.routes||{};map.setView([center.lat,center.lng],14);drawCenter();
            }
            function add(role,res){((res&&res.data)||[]).forEach(function(p){p.role=role;people.push(p);});}
            add('teacher',results[1]);add('staff',results[2]);add('student',results[3]);
            await drawRoutes(false);if(center)map.setView([center.lat,center.lng],14);
            if(!center)status("Xaritani bosib o'quv markaz joyini belgilang");
        }catch(e){status('Yuklash xatosi: '+e.message);renderList();}
        setTimeout(function(){map.invalidateSize();},300);
    });
})();
