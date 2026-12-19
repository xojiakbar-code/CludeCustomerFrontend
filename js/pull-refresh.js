/* Pull-to-refresh: phone/tablet (coarse pointer, <=1024px) only.
   Indicator descends from just below the top header (over the content),
   centred — same on every panel, Luna included. */
(function(){
  'use strict';
  var mq=window.matchMedia('(pointer: coarse) and (max-width: 1024px)');
  if(!mq.matches||!('ontouchstart' in window))return;
  var isLuna=/\/all(\.html)?$/.test(location.pathname)||
    (document.body&&document.body.classList.contains('luna-page'));
  var THRESHOLD=64,MAX=96,HIDDEN=-56;
  var el=document.createElement('div');
  el.className='ptr-indicator';el.setAttribute('role','status');
  var lang=(localStorage.getItem('language')||localStorage.getItem('lang')||'uz');
  el.setAttribute('aria-label',lang==='ru'?'Обновление':lang==='en'?'Refreshing':'Yangilash');
  el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>';
  document.body.appendChild(el);
  var svg=el.querySelector('svg');
  var startY=0,startX=0,pulling=false,ready=false,refreshing=false,vibrated=false;

  /* Luna scrolls only its messages area; other panels scroll the page. */
  function scroller(){
    return isLuna?document.querySelector('.ai-messages'):null;
  }
  function atTop(){
    var s=scroller();
    if(s)return s.scrollTop<=0;
    return (window.scrollY||document.documentElement.scrollTop||0)<=0;
  }
  /* Anchor the indicator just below the header's bottom edge so it
     slides out from under the header, not from the screen's top edge. */
  function place(){
    var h=document.querySelector('.top-header');
    if(h){
      var b=h.getBoundingClientRect().bottom;
      if(b>0&&b<240){el.style.top=(Math.round(b)+10)+'px';return;}
    }
    el.style.top='calc(env(safe-area-inset-top, 0px) + 10px)';
  }
  function blocked(target){
    if(refreshing||document.fullscreenElement)return true;
    if(document.body&&document.body.classList.contains('luna-anime-mode'))return true;
    if(!target||!target.closest)return false;
    if(isLuna&&!target.closest('.ai-messages'))return true;
    if(target.closest('input,textarea,select,[contenteditable="true"],.leaflet-container,[data-no-ptr]'))return true;
    if(target.closest('.modal,.modal-overlay,.camera-overlay,.avatar-camera,.ai-modal-bg,.ai-lightbox,.ai-composer,.ai-toolbar,.ai-history,.sidebar,.sidebar-overlay,[role="dialog"]'))return true;
    /* any open modal anywhere */
    var m=document.querySelector('.modal.show,.modal.open,.modal-overlay.show,.ai-modal-bg.open,[role="dialog"]:not([hidden])');
    if(m&&getComputedStyle(m).display!=='none')return true;
    /* inner scroller not at top (Luna messages included) */
    var n=target;
    while(n&&n!==document.body){
      if(n.scrollHeight>n.clientHeight+4&&n.scrollTop>0){
        var oy=getComputedStyle(n).overflowY;
        if(oy==='auto'||oy==='scroll')return true;
      }
      n=n.parentElement;
    }
    return false;
  }
  function render(pull){
    var p=Math.min(pull,MAX);
    el.style.opacity=String(Math.min(1,p/40));
    el.style.transform='translateY('+(HIDDEN+p)+'px) scale('+(0.6+0.4*Math.min(1,p/THRESHOLD))+')';
    svg.style.transform='rotate('+(p*3.2)+'deg)';
  }
  function reset(){
    pulling=false;ready=false;vibrated=false;
    el.classList.remove('ptr-ready');
    el.classList.add('ptr-return');
    el.style.opacity='0';
    el.style.transform='translateY('+HIDDEN+'px) scale(.6)';
    setTimeout(function(){el.classList.remove('ptr-return');},340);
  }
  document.addEventListener('touchstart',function(e){
    if(e.touches.length!==1||!atTop()||blocked(e.target))return;
    place();
    startY=e.touches[0].clientY;startX=e.touches[0].clientX;
    pulling=true;ready=false;vibrated=false;
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    if(!pulling||refreshing)return;
    var dy=e.touches[0].clientY-startY,dx=e.touches[0].clientX-startX;
    if(dy<=0||Math.abs(dx)>Math.abs(dy)*1.4){if(dy<-10)reset();return;}
    if(!atTop()){reset();return;}
    if(dy>8)e.preventDefault();
    var pull=dy*0.55;
    render(pull);
    var now=pull>=THRESHOLD;
    if(now&&!ready&&!vibrated){vibrated=true;if(navigator.vibrate)navigator.vibrate(12);}
    ready=now;
    el.classList.toggle('ptr-ready',ready);
  },{passive:false});
  function end(){
    if(!pulling)return;
    if(ready&&!refreshing){
      refreshing=true;pulling=false;
      el.classList.remove('ptr-ready','ptr-return');
      el.classList.add('ptr-spinning');
      el.style.opacity='1';
      el.style.transform='translateY(8px) scale(1)';
      svg.style.transform='';
      if(navigator.vibrate)navigator.vibrate(20);
      setTimeout(function(){location.reload();},480);
    }else reset();
  }
  document.addEventListener('touchend',end,{passive:true});
  document.addEventListener('touchcancel',function(){if(!refreshing)reset();},{passive:true});
})();
