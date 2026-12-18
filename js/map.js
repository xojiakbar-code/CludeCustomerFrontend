// XARITA — OSM/Sputnik + OSRM piyoda yo'llar (o'qituvchi/xodim/o'quvchi)
(function () {
    'use strict';
    var DEFAULT_CENTER = [40.7821, 72.3442];
    var map, centerMarker, radiusCircle, osmLayer, satLayer, labelLayer, layerMode = 'map';
    try { layerMode = localStorage.getItem('cludeMapLayer') === 'satellite' ? 'satellite' : 'map'; } catch (e) {}
    var center = null, people = [], routes = {}, routeLayers = {}, markers = {};
    var pickKey = null, filter = 'all', dirty = false, soloKey = null, gpsCircle = null;
    /* b141: jonli GPS navigatsiya (Yandex/Google uslubi) */
    var gpsWatchId = null, gpsMarker = null, gpsPos = null, gpsHeading = null, gpsFollow = true;
    var navLayer = null, navCasing = null, navLastPos = null, navLastAt = 0, navBusy = false, navGen = 0;
    var mapBearing = 0, clickSeq = { n: 0, at: 0, x: 0, y: 0 }, lastPanAt = 0;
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
            {maxZoom:19,keepBuffer:6,updateWhenIdle:false,subdomains:'abcd',referrerPolicy:'strict-origin-when-cross-origin',
             attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'});
        bindTileWatch(osmLayer);
        osmLayer.addTo(map);
        refreshMapSize();
    }
    function bindTileWatch(layer){
        layer.on('tileload',function(e){tileLoaded=true;clearTimeout(tileWatch);
            if(e.tile){e.tile.style.visibility='visible';delete e.tile.dataset.retry;}});
        layer.on('tileerror',function(e){
            /* Buzilgan plitka qora qolmasin: muqobil host bilan 3 martagacha qayta urinish */
            var tile=e.tile;
            if(tile){
                var n=parseInt(tile.dataset.retry||'0',10);
                if(n<3){
                    tile.dataset.retry=String(n+1);
                    tile.style.visibility='hidden';
                    var src=tile.src.split('?')[0];
                    if(src.indexOf('server.arcgisonline.com')>-1)src=src.replace('server.arcgisonline.com','services.arcgisonline.com');
                    else if(src.indexOf('services.arcgisonline.com')>-1)src=src.replace('services.arcgisonline.com','server.arcgisonline.com');
                    setTimeout(function(){tile.src=src+'?retry='+(n+1);},400*(n+1));
                    return;
                }
                tile.style.visibility='hidden';
            }
            if(++tileErrors>=4&&!tileLoaded)fallbackTiles();
        });
    }
    function initMap(){
        map=L.map('map',{zoomControl:true,doubleClickZoom:false}).setView(center?[center.lat,center.lng]:DEFAULT_CENTER,center?14:12);
        osmLayer=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,keepBuffer:6,updateWhenIdle:false,referrerPolicy:'strict-origin-when-cross-origin',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
        satLayer=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,maxNativeZoom:18,keepBuffer:6,updateWhenIdle:false,referrerPolicy:'strict-origin-when-cross-origin',attribution:'Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics'});
        labelLayer=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,maxNativeZoom:15,keepBuffer:6,updateWhenIdle:false,referrerPolicy:'strict-origin-when-cross-origin',attribution:'&copy; Esri'});
        bindTileWatch(osmLayer);bindTileWatch(satLayer);bindTileWatch(labelLayer);
        applyLayer(layerMode);
        refreshMapSize();
        if(window.ResizeObserver){
            var ro=new ResizeObserver(function(){if(map)map.invalidateSize({pan:false});});
            ro.observe(document.getElementById('map'));
        }
        window.addEventListener('resize',refreshMapSize);
        map.on('dragstart',function(){ if(gpsWatchId!==null&&gpsFollow){gpsFollow=false;updateGpsBtn();} });
        map.on('click',function(e){
            var ll=clickLatLng(e);
            if(pickKey){var p=people.find(function(x){return key(x)===pickKey;});if(p)setHome(p,ll.lat,ll.lng);return;}
            /* Bitta bosish markazni ko'chirmaydi — faqat 3 marta ketma-ket bosilsa ko'chadi */
            var now=Date.now(), pt=e.containerPoint||{x:0,y:0};
            if(now-clickSeq.at>900||Math.hypot(pt.x-clickSeq.x,pt.y-clickSeq.y)>48)clickSeq.n=0;
            clickSeq.n++;clickSeq.at=now;clickSeq.x=pt.x;clickSeq.y=pt.y;
            if(clickSeq.n>=3){clickSeq.n=0;setCenter(ll.lat,ll.lng,'');status("Markaz ko'chirildi");recalcNav(true);}
            else status("Markazni ko'chirish uchun yana "+(3-clickSeq.n)+" marta bosing");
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
        dirty=true;drawCenter();status("Markaz belgilandi — saqlanyapti...");scheduleAutoSave();recalcNav(true);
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
        drawRoutes(!(gpsWatchId!==null&&soloKey)).then(function(){
            if(soloKey&&markers[soloKey]&&gpsWatchId===null)markers[soloKey].openPopup();
            recalcNav(true);
        });
    }
    /* ---- b141 jonli GPS navigatsiya ---- */
    function toRad(d){return d*Math.PI/180;}
    function distM(a,b){var R=6371000,dLa=toRad(b.lat-a.lat),dLo=toRad(b.lng-a.lng);
        var h=Math.sin(dLa/2)*Math.sin(dLa/2)+Math.cos(toRad(a.lat))*Math.cos(toRad(b.lat))*Math.sin(dLo/2)*Math.sin(dLo/2);
        return 2*R*Math.asin(Math.sqrt(h));}
    function bearingDeg(a,b){var y=Math.sin(toRad(b.lng-a.lng))*Math.cos(toRad(b.lat));
        var x=Math.cos(toRad(a.lat))*Math.sin(toRad(b.lat))-Math.sin(toRad(a.lat))*Math.cos(toRad(b.lat))*Math.cos(toRad(b.lng-a.lng));
        return (Math.atan2(y,x)*180/Math.PI+360)%360;}
    function destPoint(a,brg,meters){var R=6371000,d=meters/R,t=toRad(brg),la=toRad(a.lat),lo=toRad(a.lng);
        var la2=Math.asin(Math.sin(la)*Math.cos(d)+Math.cos(la)*Math.sin(d)*Math.cos(t));
        var lo2=lo+Math.atan2(Math.sin(t)*Math.sin(d)*Math.cos(la),Math.cos(d)-Math.sin(la)*Math.sin(la2));
        return{lat:la2*180/Math.PI,lng:lo2*180/Math.PI};}
    function smoothHeading(prev,next){if(prev===null||prev===undefined)return next;
        var diff=((next-prev+540)%360)-180;return (prev+diff*0.45+360)%360;}
    function applyBearing(){
        var wrap=document.getElementById('mapWrap');if(!wrap)return;
        var el=document.getElementById('map'),w=el.clientWidth||1,h=el.clientHeight||1;
        var t=Math.abs(toRad(mapBearing));
        var scale=mapBearing?Math.max(Math.abs(Math.cos(t))+(h/w)*Math.abs(Math.sin(t)),
                                       Math.abs(Math.cos(t))+(w/h)*Math.abs(Math.sin(t)))+0.02:1;
        wrap.style.setProperty('--map-bearing',mapBearing+'deg');
        wrap.style.setProperty('--map-scale',scale.toFixed(3));
    }
    function clickLatLng(e){
        if(!mapBearing||!e.originalEvent)return e.latlng;
        /* Xarita burilgan: bosilgan nuqtani teskari burib haqiqiy koordinatani topamiz */
        var el=document.getElementById('map'),r=el.getBoundingClientRect();
        var cx=r.left+r.width/2,cy=r.top+r.height/2;
        var dx=e.originalEvent.clientX-cx,dy=e.originalEvent.clientY-cy;
        var t=toRad(-mapBearing),scale=parseFloat(getComputedStyle(document.getElementById('mapWrap')).getPropertyValue('--map-scale'))||1;
        var x=(dx*Math.cos(t)-dy*Math.sin(t))/scale+el.clientWidth/2;
        var y=(dx*Math.sin(t)+dy*Math.cos(t))/scale+el.clientHeight/2;
        return map.containerPointToLatLng([x,y]);
    }
    function navDest(){
        if(soloKey){var p=people.find(function(x){return key(x)===soloKey;});var l=p&&pLoc(p);if(l)return l;}
        return center?{lat:center.lat,lng:center.lng}:null;
    }
    function navInfo(text){var el=document.getElementById('mapNavInfo');if(!el)return;
        el.textContent=text||'';el.style.display=text?'flex':'none';}
    async function recalcNav(force){
        if(gpsWatchId===null||!gpsPos)return;
        var dest=navDest();if(!dest){navInfo('');return;}
        var now=Date.now();
        if(!force&&navLastPos&&distM(navLastPos,gpsPos)<20&&now-navLastAt<8000)return;
        if(navBusy&&!force)return;
        navBusy=true;navLastPos={lat:gpsPos.lat,lng:gpsPos.lng};navLastAt=now;
        var gen=++navGen,from={lat:gpsPos.lat,lng:gpsPos.lng};
        try{
            var r=await fetchRoute(from,dest);
            if(gen!==navGen||gpsWatchId===null)return;
            drawNav(r.geometry,false);
            navInfo(fmtDist(r.distance)+' \u00b7 piyoda '+fmtDur(walkSec(r.distance)));
        }catch(err){
            if(gen!==navGen||gpsWatchId===null)return;
            drawNav([[from.lat,from.lng],[dest.lat,dest.lng]],true);
            navInfo(fmtDist(distM(from,dest))+' \u00b7 piyoda '+fmtDur(walkSec(distM(from,dest))));
        }
        navBusy=false;
    }
    function drawNav(geom,fallback){
        if(navCasing)map.removeLayer(navCasing);
        if(navLayer)map.removeLayer(navLayer);
        navCasing=L.polyline(geom,{color:'#fff',weight:9,opacity:0.9,lineCap:'round'}).addTo(map);
        navLayer=L.polyline(geom,{color:'#1a73e8',weight:6,opacity:0.95,lineCap:'round',dashArray:fallback?'2 10':null}).addTo(map);
        if(gpsMarker)gpsMarker.bringToFront();
    }
    function gpsIcon(){
        var rot=gpsHeading===null?0:(gpsHeading-45);
        return L.divIcon({className:'',html:'<div class="gps-live"><span class="gps-live-arrow" style="transform:rotate('+rot+'deg)"><i class="fas fa-location-arrow"></i></span></div>',iconSize:[40,40],iconAnchor:[20,20]});
    }
    function smartFollow(){
        if(!gpsFollow||!gpsPos)return;
        var now=Date.now();if(now-lastPanAt<900)return;
        var zoom=map.getZoom();
        if(zoom>=16){
            /* Smart map: marker pastda, oldindagi yo'l ko'rinib turadi */
            var mpp=156543.03392*Math.cos(toRad(gpsPos.lat))/Math.pow(2,zoom);
            var ahead=gpsHeading===null?gpsPos:destPoint(gpsPos,gpsHeading,110*mpp);
            lastPanAt=now;map.panTo([ahead.lat,ahead.lng],{animate:true,duration:0.8});
        }else if(!map.getBounds().pad(-0.18).contains([gpsPos.lat,gpsPos.lng])){
            lastPanAt=now;map.panTo([gpsPos.lat,gpsPos.lng],{animate:true,duration:0.8});
        }
    }
    function onGps(pos){
        var lat=pos.coords.latitude,lng=pos.coords.longitude;
        var prev=gpsPos;gpsPos={lat:lat,lng:lng};
        var speed=pos.coords.speed,heading=pos.coords.heading;
        if(heading!==null&&heading!==undefined&&isFinite(heading)&&(speed===null||speed===undefined||speed>0.5))
            gpsHeading=smoothHeading(gpsHeading,heading);
        else if(prev&&distM(prev,gpsPos)>=5)
            gpsHeading=smoothHeading(gpsHeading,bearingDeg(prev,gpsPos));
        if(gpsCircle)map.removeLayer(gpsCircle);
        if(pos.coords.accuracy)gpsCircle=L.circle([lat,lng],{radius:pos.coords.accuracy,color:'#1a73e8',weight:1,fillColor:'#1a73e8',fillOpacity:0.12}).addTo(map);
        if(!gpsMarker)gpsMarker=L.marker([lat,lng],{icon:gpsIcon(),zIndexOffset:2000,interactive:false}).addTo(map);
        else{gpsMarker.setLatLng([lat,lng]);gpsMarker.setIcon(gpsIcon());}
        /* Heading-up: harakat yo'nalishi tepada bo'lishi uchun xarita buriladi */
        if(gpsFollow&&gpsHeading!==null&&(speed===null||speed===undefined||speed>0.5||(prev&&distM(prev,gpsPos)>=5))){
            var target=-gpsHeading;
            while(target-mapBearing>180)target-=360;
            while(target-mapBearing<-180)target+=360;
            mapBearing=target;applyBearing();
        }
        smartFollow();
        recalcNav(false);
    }
    function updateGpsBtn(){
        var btn=document.getElementById('mapGpsBtn');if(!btn)return;
        btn.classList.toggle('tracking',gpsWatchId!==null);
        btn.classList.toggle('follow-off',gpsWatchId!==null&&!gpsFollow);
        btn.title=gpsWatchId===null?'GPS orqali joylashuvni aniqlash':(gpsFollow?'GPS kuzatuvni to\'xtatish':'Joylashuvimga qaytish');
        btn.setAttribute('aria-label',btn.title);
    }
    function stopGps(msg){
        if(gpsWatchId!==null)navigator.geolocation.clearWatch(gpsWatchId);
        gpsWatchId=null;gpsPos=null;gpsHeading=null;navGen++;
        if(gpsMarker){map.removeLayer(gpsMarker);gpsMarker=null;}
        if(gpsCircle){map.removeLayer(gpsCircle);gpsCircle=null;}
        if(navLayer){map.removeLayer(navLayer);navLayer=null;}
        if(navCasing){map.removeLayer(navCasing);navCasing=null;}
        mapBearing=0;applyBearing();navInfo('');updateGpsBtn();
        if(msg)status(msg);
    }
    function detectGps(){
        if(gpsWatchId!==null){
            if(!gpsFollow){gpsFollow=true;updateGpsBtn();lastPanAt=0;smartFollow();
                if(gpsPos&&map.getZoom()<16)map.flyTo([gpsPos.lat,gpsPos.lng],16);return;}
            stopGps("GPS kuzatuv to'xtatildi");return;
        }
        if(!navigator.geolocation){status("Joylashuvni aniqlab bo'lmadi");return;}
        var btn=document.getElementById('mapGpsBtn');
        if(btn)btn.classList.add('loading');
        status('Joylashuv aniqlanmoqda...');
        gpsFollow=true;
        gpsWatchId=navigator.geolocation.watchPosition(function(pos){
            if(btn)btn.classList.remove('loading');
            var first=!gpsPos;
            onGps(pos);updateGpsBtn();
            if(first){
                status("GPS yoqildi — harakat real vaqtda ko'rinadi");
                if(map.getZoom()<16)map.flyTo([gpsPos.lat,gpsPos.lng],16);
                recalcNav(true);
            }
        },function(err){
            if(btn)btn.classList.remove('loading');
            stopGps(err&&err.code===1?'Joylashuvga ruxsat berilmadi':"Joylashuvni aniqlab bo'lmadi");
        },{enableHighAccuracy:true,timeout:20000,maximumAge:1000});
        updateGpsBtn();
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
            /* Fullscreen o'lchami o'zgargach plitkalar butun ekranni qoplasin */
            [60,250,600,1200].forEach(function(ms){setTimeout(function(){
                if(!map)return;
                map.invalidateSize({pan:false});applyBearing();
                if(ms===600)[osmLayer,satLayer,labelLayer].forEach(function(l){if(l&&map.hasLayer(l))l.redraw();});
            },ms);});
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
            if(!center)status("Markazni belgilash uchun xaritani 3 marta ketma-ket bosing");
        }catch(e){status('Yuklash xatosi: '+e.message);renderList();}
        setTimeout(function(){map.invalidateSize();},300);
    });
})();
