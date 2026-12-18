// Telegram panel: phone -> login code -> optional 2FA password (MTProto).
const L = {
uz:{title:"Poof akkauntni bog'lash",desc:"Telefon raqamingizni kiriting — Poof ilovangizga (yoki SMS orqali) tasdiqlash kodi boradi. Kodni kiriting, akkaunt bog'lanadi.",phone:"Telefon raqam",send:"Kod yuborish",sending:"Yuborilmoqda...",code:"Tasdiqlash kodi",codeSent:"Kod yuborildi. Poof ilovangizdagi kodni kiriting.",verify:"Tasdiqlash",checking:"Tekshirilmoqda...",pass:"Ikki bosqichli parol (2FA)",passHint:"Akkauntingizda 2FA yoqilgan — bulut parolingizni kiriting.",back:"Orqaga",resend:"Qayta yuborish",unlink:"Bog'lanishni uzish",refresh:"Yangilash",hint:"Kod 10 daqiqa amal qiladi. Sessiya serverda shifrlangan saqlanadi.",loading:"Yuklanmoqda...",not:"Hali bog'lanmagan",linked:"Bog'langan",err:"Xatolik yuz berdi",
setup:"⚠ Server sozlamalari hali tayyor emas, shuning uchun kod yuborib bo'lmaydi. Birozdan keyin qayta urining.",
e:{phone_invalid:"Telefon raqam noto'g'ri. Masalan: +998 90 123 45 67",code_invalid:"Kod noto'g'ri, qayta tekshirib kiriting.",code_expired:"Kod muddati tugadi. Qaytadan kod yuboring.",password_invalid:"Parol noto'g'ri.",too_many_attempts:"Urinishlar ko'p bo'ldi. Qaytadan kod yuboring.",api_not_configured:"Server sozlamalari tayyor emas.",api_invalid:"Serverdagi Poof API kalitlari mos emas.",flood_wait:"Juda ko'p urinish. Biroz kutib qayta urining.",session_expired:"Sessiya muddati tugadi. Qaytadan kod yuboring.",telegram_unavailable:"Poof serveriga ulanib bo'lmadi. Birozdan keyin qayta urining.",server_unavailable:"Server vaqtincha javob bermadi (ikkinchi server tushgan bo'lishi mumkin). Qayta urining.",telegram_error:"Poof xatosi. Qayta urining.",auth_key_duplicated:"Sessiya boshqa serverda ochiq edi, qayta ulanmoqda. Bir necha soniyadan keyin qayta urining."}},
ru:{title:"Подключить аккаунт Poof",desc:"Введите номер телефона — код подтверждения придёт в приложение Poof (или по SMS). Введите код, и аккаунт подключится.",phone:"Номер телефона",send:"Отправить код",sending:"Отправка...",code:"Код подтверждения",codeSent:"Код отправлен. Введите код из приложения Poof.",verify:"Подтвердить",checking:"Проверка...",pass:"Пароль двухэтапной проверки (2FA)",passHint:"В аккаунте включена 2FA — введите облачный пароль.",back:"Назад",resend:"Отправить снова",unlink:"Отключить",refresh:"Обновить",hint:"Код действует 10 минут. Сессия хранится на сервере в зашифрованном виде.",loading:"Загрузка...",not:"Ещё не подключено",linked:"Подключено",err:"Произошла ошибка",
setup:"⚠ Настройки сервера ещё не готовы, поэтому код отправить нельзя. Попробуйте позже.",
e:{phone_invalid:"Неверный номер телефона. Например: +998 90 123 45 67",code_invalid:"Неверный код, проверьте и введите снова.",code_expired:"Срок кода истёк. Отправьте код заново.",password_invalid:"Неверный пароль.",too_many_attempts:"Слишком много попыток. Отправьте код заново.",api_not_configured:"Настройки сервера не готовы.",api_invalid:"Ключи Poof API на сервере не совпадают.",flood_wait:"Слишком много попыток. Подождите и попробуйте снова.",session_expired:"Сессия истекла. Отправьте код заново.",telegram_unavailable:"Не удалось подключиться к серверу Poof. Попробуйте позже.",server_unavailable:"Сервер временно не ответил. Попробуйте снова.",telegram_error:"Ошибка Poof. Попробуйте снова.",auth_key_duplicated:"Сессия была открыта на другом сервере, переподключаемся. Повторите через несколько секунд."}},
en:{title:"Link your Poof account",desc:"Enter your phone number — a confirmation code will arrive in your Poof app (or by SMS). Enter the code and the account is linked.",phone:"Phone number",send:"Send code",sending:"Sending...",code:"Confirmation code",codeSent:"Code sent. Enter the code from your Poof app.",verify:"Verify",checking:"Checking...",pass:"Two-step verification password (2FA)",passHint:"2FA is enabled on your account — enter your cloud password.",back:"Back",resend:"Resend code",unlink:"Unlink",refresh:"Refresh",hint:"The code is valid for 10 minutes. The session is stored encrypted on the server.",loading:"Loading...",not:"Not linked yet",linked:"Linked",err:"An error occurred",
setup:"⚠ Server settings are not ready yet, so a code cannot be sent. Try again later.",
e:{phone_invalid:"Invalid phone number. Example: +998 90 123 45 67",code_invalid:"Wrong code, check it and try again.",code_expired:"The code expired. Send a new code.",password_invalid:"Wrong password.",too_many_attempts:"Too many attempts. Send a new code.",api_not_configured:"Server settings are not ready.",api_invalid:"Poof API keys on the server do not match.",flood_wait:"Too many attempts. Wait a bit and try again.",session_expired:"Session expired. Send a new code.",telegram_unavailable:"Could not reach Poof servers. Try again shortly.",server_unavailable:"Server temporarily unavailable. Try again.",telegram_error:"Poof error. Try again.",auth_key_duplicated:"Session was open on another server, reconnecting. Try again in a few seconds."}}};
const lang=()=>{const x=localStorage.getItem('admin-language')||'uz';return L[x]?x:'uz'};
const d=()=>L[lang()];
let step='phone', configured=true, linked=false;
// b162: flag IMAGES (Windows has no flag emoji — it showed 'UZ' text) in
// their own colours from flagcdn, and country names always in original
// English (Uzbekistan, Ukraine...) whatever the UI language is.
const TG_DIAL="AD376 AE971 AF93 AG1 AI1 AL355 AM374 AO244 AQ672 AR54 AS1 AT43 AU61 AW297 AX358 AZ994 BA387 BB1 BD880 BE32 BF226 BG359 BH973 BI257 BJ229 BL590 BM1 BN673 BO591 BQ599 BR55 BS1 BT975 BV47 BW267 BY375 BZ501 CA1 CC61 CD243 CF236 CG242 CH41 CI225 CK682 CL56 CM237 CN86 CO57 CR506 CU53 CV238 CW599 CX61 CY357 CZ420 DE49 DJ253 DK45 DM1 DO1 DZ213 EC593 EE372 EG20 EH212 ER291 ES34 ET251 FI358 FJ679 FK500 FM691 FO298 FR33 GA241 GB44 GD1 GE995 GF594 GG44 GH233 GI350 GL299 GM220 GN224 GP590 GQ240 GR30 GS500 GT502 GU1 GW245 GY592 HK852 HM672 HN504 HR385 HT509 HU36 ID62 IE353 IL972 IM44 IN91 IO246 IQ964 IR98 IS354 IT39 JE44 JM1 JO962 JP81 KE254 KG996 KH855 KI686 KM269 KN1 KP850 KR82 KW965 KY1 KZ7 LA856 LB961 LC1 LI423 LK94 LR231 LS266 LT370 LU352 LV371 LY218 MA212 MC377 MD373 ME382 MF590 MG261 MH692 MK389 ML223 MM95 MN976 MO853 MP1 MQ596 MR222 MS1 MT356 MU230 MV960 MW265 MX52 MY60 MZ258 NA264 NC687 NE227 NF672 NG234 NI505 NL31 NO47 NP977 NR674 NU683 NZ64 OM968 PA507 PE51 PF689 PG675 PH63 PK92 PL48 PM508 PN64 PR1 PS970 PT351 PW680 PY595 QA974 RE262 RO40 RS381 RU7 RW250 SA966 SB677 SC248 SD249 SE46 SG65 SH290 SI386 SJ47 SK421 SL232 SM378 SN221 SO252 SR597 SS211 ST239 SV503 SX1 SY963 SZ268 TC1 TD235 TF262 TG228 TH66 TJ992 TK690 TL670 TM993 TN216 TO676 TR90 TT1 TV688 TW886 TZ255 UA380 UG256 UM1 US1 UY598 UZ998 VA39 VC1 VE58 VG1 VI1 VN84 VU678 WF681 WS685 YE967 YT262 ZA27 ZM260 ZW263 XK383 AC247 TA290";
const TG_SEARCH={uz:"Davlat yoki kod qidirish",ru:"Поиск страны или кода",en:"Search country or code"};
const TG_NO_COUNTRY={uz:"Davlat topilmadi",ru:"Страна не найдена",en:"No country found"};
let tgCountries=null,tgCountryIso=localStorage.getItem('tg-country-iso')||'UZ',tgActiveCountry=0;
const tgFlagImg=(iso,alt)=>'<img src="https://flagcdn.com/w80/'+iso.toLowerCase()+'.png" srcset="https://flagcdn.com/w160/'+iso.toLowerCase()+'.png 2x" alt="'+esc(alt||iso)+'" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'">';
const tgNorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’ʻʼ`']/g,'').replace(/\s+/g,' ').trim();
function tgBuildCountries(){
 if(tgCountries)return tgCountries;
 const names={};
 for(const l of ['uz','ru','en']){try{names[l]=new Intl.DisplayNames([l],{type:'region'})}catch(_){names[l]=null}}
 tgCountries=TG_DIAL.split(' ').map(x=>{
  const iso=x.slice(0,2),dial=x.slice(2),n={};
  for(const l of ['uz','ru','en']){try{n[l]=(names[l]&&names[l].of(iso))||iso}catch(_){n[l]=iso}}
  return{iso,dial,n,search:tgNorm(iso+' +'+dial+' '+dial+' '+n.uz+' '+n.ru+' '+n.en)};
 }).sort((a,b)=>a.n.en.localeCompare(b.n.en,'en'));
 return tgCountries;
}
function tgSelectedCountry(){
 const list=tgBuildCountries();
 return list.find(c=>c.iso===tgCountryIso)||list.find(c=>c.dial===(localStorage.getItem('tg-country-code')||'998'))||list.find(c=>c.iso==='UZ');
}
function tgApplyCountry(c,focusPhone){
 tgCountryIso=c.iso;tgCountry.value=c.dial;
 localStorage.setItem('tg-country-iso',c.iso);localStorage.setItem('tg-country-code',c.dial);
 tgCountryFlag.innerHTML=tgFlagImg(c.iso,c.n.en);tgCountryName.textContent=c.n.en;tgDial.textContent='+'+c.dial;
 tgCountrySearch.placeholder=TG_SEARCH[lang()]||TG_SEARCH.uz;
 tgPhone.placeholder=c.iso==='UZ'?'90 123 45 67':(lang()==='ru'?'Номер телефона':lang()==='en'?'Phone number':'Telefon raqam');
 if(focusPhone)tgPhone.focus();
}
function tgRenderCountries(q){
 const list=tgBuildCountries(),needle=tgNorm(q).replace(/^\+/,'');
 const found=!needle?list:list.filter(c=>c.search.includes(needle));
 tgActiveCountry=Math.max(0,Math.min(tgActiveCountry,found.length-1));
 if(!found.length){tgCountryList.innerHTML='<div class="tg-country-empty">'+esc(TG_NO_COUNTRY[lang()]||TG_NO_COUNTRY.uz)+'</div>';return found}
 const frag=document.createDocumentFragment();
 found.forEach((c,i)=>{
  const b=document.createElement('button');b.type='button';b.className='tg-country-item'+(c.iso===tgCountryIso?' selected':'')+(i===tgActiveCountry?' active':'');
  b.setAttribute('role','option');b.dataset.iso=c.iso;
  b.innerHTML='<span class="tg-flag">'+tgFlagImg(c.iso,c.n.en)+'</span><span class="tg-country-name">'+esc(c.n.en)+'</span><span class="tg-country-code">+'+c.dial+'</span>';
  b.onclick=()=>{tgApplyCountry(c,true);tgCloseCountries()};
  frag.appendChild(b);
 });
 tgCountryList.replaceChildren(frag);
 return found;
}
function tgOpenCountries(){
 tgPhoneBox.classList.add('open');tgCountryBtn.setAttribute('aria-expanded','true');
 tgCountrySearch.value='';const found=tgRenderCountries('');
 tgActiveCountry=Math.max(0,found.findIndex(c=>c.iso===tgCountryIso));tgRenderCountries('');
 setTimeout(()=>{tgCountrySearch.focus();
  const sel=tgCountryList.querySelector('.selected');if(sel)sel.scrollIntoView({block:'center'})},0);
}
function tgCloseCountries(){tgPhoneBox.classList.remove('open');tgCountryBtn.setAttribute('aria-expanded','false')}
tgCountryBtn.onclick=()=>tgPhoneBox.classList.contains('open')?tgCloseCountries():tgOpenCountries();
tgCountrySearch.addEventListener('input',()=>{tgActiveCountry=0;tgRenderCountries(tgCountrySearch.value)});
tgCountrySearch.addEventListener('keydown',e=>{
 const items=[...tgCountryList.querySelectorAll('.tg-country-item')];
 if(e.key==='Escape'){tgCloseCountries();tgCountryBtn.focus()}
 else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!items.length)return;
  tgActiveCountry=(tgActiveCountry+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;
  items.forEach((x,i)=>x.classList.toggle('active',i===tgActiveCountry));
  items[tgActiveCountry].scrollIntoView({block:'nearest'})}
 else if(e.key==='Enter'){e.preventDefault();if(items[tgActiveCountry])items[tgActiveCountry].click()}
});
document.addEventListener('click',e=>{if(!tgPhoneBox.contains(e.target))tgCloseCountries()});
tgApplyCountry(tgSelectedCountry(),false);
function localNumber(){let v=tgPhone.value.replace(/\D/g,'');const cc=tgCountry.value;if(v.startsWith(cc)&&v.length>cc.length+6)v=v.slice(cc.length);return v.replace(/^0+/,'')}
tgPhone.addEventListener('input',()=>{let v=localNumber().slice(0,15);if(tgCountry.value==='998')v=v.replace(/(\d{2})(\d{3})(\d{2})(\d{0,2})/,(m,a,b,c,d2)=>[a,b,c,d2].filter(Boolean).join(' '));tgPhone.value=v});
function esc(s){return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
// b156 single-host pin: MTProto session must live on ONE server only
// (AUTH_KEY_DUPLICATED when LB spread chats over Render+Abasthan).
// All telegram-account calls go straight to Render, bypassing the LB.
const TG_BASE='https://cludecustomerbackend.onrender.com';
async function tgReq(path,opts){opts=opts||{};let last=null;
// b157: AUTH_KEY_DUPLICATED clears only when the other server's pooled
// client idles out (~2min) — keep auto-retrying much longer for that code.
for(let i=0;i<10;i++){try{const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),60000);
const r=await fetch(TG_BASE+path,{method:opts.method||'GET',mode:'cors',credentials:'include',signal:ctl.signal,headers:{'Content-Type':'application/json','Accept':'application/json','Authorization':API.getToken()?'Bearer '+API.getToken():''},body:opts.body});
clearTimeout(to);let data=null;try{data=await r.json()}catch(_){}
last=data&&typeof data==='object'?data:{success:false,status:r.status};
if(r.status&&last.status==null)last.status=r.status;
if(last.success!==false)return last;
const dup=last.code==='auth_key_duplicated';
const retryable=r.status===502||r.status===503||r.status===504||dup||last.code==='server_unavailable';
if(!retryable||i===(dup?9:3))return last;
}catch(e){last={success:false,status:0,networkError:true,timeout:e&&e.name==='AbortError'};if(i===3)return last}
await new Promise(s2=>setTimeout(s2,last&&last.code==='auth_key_duplicated'?Math.min(15000,3000*(i+1)):1500*(i+1)))}
return last}
// Header buttons must never disappear after load/render/error.
function ensureHead(){try{tgChatsTitle.textContent=cd().chats;
[tgUnlink2].forEach(b=>{if(b){b.style.display='inline-flex';b.style.visibility='visible';b.style.opacity='1';b.style.flexShrink='0'}});
const head=document.querySelector('.tg-list-head');if(head){head.style.display='flex';head.style.visibility='visible'}}catch(_){}}
function showStep(s){step=s;tgPhoneStep.style.display=(!linked&&configured&&s==='phone')?'':'none';tgCodeStep.style.display=(!linked&&configured&&s==='code')?'':'none';tgPassStep.style.display=(!linked&&configured&&s==='password')?'':'none';tgSetup.style.display=configured?'none':'';tgLinkedActions.style.display=linked?'flex':'none'}
function tr(){const x=d();tgTitle.textContent=x.title;tgDesc.textContent=x.desc;tgPhoneLabel.textContent=x.phone;tgSendCode.textContent=x.send;tgCodeLabel.textContent=x.code;tgVerifyCode.textContent=x.verify;tgPassLabel.textContent=x.pass;tgVerifyPass.textContent=x.verify;tgBack1.textContent=x.back;tgBack2.textContent=x.back;tgResend.textContent=x.resend;tgUnlink.textContent=x.unlink;tgHint.textContent=x.hint;tgSetup.innerHTML=x.setup;try{tgCountries=null;tgApplyCountry(tgSelectedCountry(),false)}catch(_){}showStep(step)}
function errText(e){const x=d();if(!e)return x.err;
if(e.status===502||e.status===503||e.status===504||e.status===0||e.status===408||e.networkError||e.timeout)return x.e.server_unavailable;
const code=e.code||e.message;let t=x.e[code];
if(!t)return (e.detail&&e.detail!==code)?x.e.telegram_error+' ('+e.detail+')':(e.message&&e.message!=='Xatolik yuz berdi!'?e.message:x.e.telegram_error);
if(code==='flood_wait'&&e.seconds)t+=' ('+e.seconds+'s)';
if(code==='telegram_error'&&e.detail)t+=' ('+e.detail+')';
return t}
// LB may route to a down instance (502/503/timeout): retry, backend is idempotent.
async function tgPost(path,body){let r;for(let i=0;i<3;i++){r=await tgReq(path,{method:'POST',body:JSON.stringify(body)});
if(!(r&&(r.status===502||r.status===503||r.status===504||r.status===0||r.status===408||r.networkError||r.timeout)))return r;
await new Promise(s2=>setTimeout(s2,800))}return r}
async function load(){tr();try{let r=await tgReq('/api/telegram-account');
// LB may hit a backend instance whose env/deploy lags; retry a few times
// before declaring not-configured (other instance may already be ready).
for(let i=0;i<3&&r&&r.success&&!r.apiConfigured;i++){await new Promise(s=>setTimeout(s,700));const r2=await tgReq('/api/telegram-account');if(r2&&r2.success)r=r2;if(r.apiConfigured)break}
configured=!!r.apiConfigured;linked=!!r.linked;
 if(linked){const a=r.account||{};tgStatus.innerHTML='✅ <b>'+d().linked+'</b>: '+esc([a.firstName,a.lastName].filter(Boolean).join(' '))+(a.username?' (@'+esc(a.username)+')':'')+(a.phone?' · '+esc(a.phone):'')}
 else{tgStatus.textContent='○ '+d().not;if(r.pendingStage)step=r.pendingStage}
 tr();
}catch(e){tgStatus.textContent=d().err}finally{document.body.classList.toggle('tg-linked',!!linked);document.body.classList.remove('tg-checking');ensureHead()}}
async function busy(btn,label,fn){const old=btn.textContent;btn.disabled=true;btn.textContent=label;try{const r=await fn();if(r&&r.success===false)throw r}catch(e){tgStatus.textContent='⚠ '+errText(e);if(e&&e.code==='api_not_configured'){load()}if(e&&(e.code==='session_expired'||e.code==='code_expired')){step='phone'}}btn.disabled=false;btn.textContent=old;tr()}
function sendCode(btn){return busy(btn,d().sending,async()=>{const local=localNumber();if(local.length<7)throw{code:'phone_invalid'};let r=await tgPost('/api/telegram-account/phone',{phone:local,countryCode:tgCountry.value});
if(r&&r.code==='api_not_configured'){await new Promise(s=>setTimeout(s,700));r=await tgPost('/api/telegram-account/phone',{phone:local,countryCode:tgCountry.value})}tgStatus.textContent='📩 '+d().codeSent+(r.phone?' ('+r.phone+')':'');step='code';setTimeout(()=>tgCode.focus(),50);return r})}
tgSendCode.onclick=()=>sendCode(tgSendCode);
tgResend.onclick=()=>sendCode(tgResend);
tgVerifyCode.onclick=()=>busy(tgVerifyCode,d().checking,async()=>{const r=await tgPost('/api/telegram-account/code',{code:tgCode.value});if(r.linked){tgCode.value='';await load();return r}if(r.passwordNeeded){tgStatus.textContent='🔐 '+d().passHint;step='password';setTimeout(()=>tgPassword.focus(),50)}else{tgCode.value='';await load()}return r});
tgVerifyPass.onclick=()=>busy(tgVerifyPass,d().checking,async()=>{const r=await tgPost('/api/telegram-account/password',{password:tgPassword.value});tgPassword.value='';await load();return r});
tgBack1.onclick=tgBack2.onclick=()=>{step='phone';tr()};
tgPhone.onkeydown=e=>{if(e.key==='Enter')tgSendCode.click()};
tgCode.onkeydown=e=>{if(e.key==='Enter')tgVerifyCode.click()};
tgPassword.onkeydown=e=>{if(e.key==='Enter')tgVerifyPass.click()};
tgUnlink.onclick=async()=>{tgCacheClear();await tgReq('/api/telegram-account',{method:'DELETE'});step='phone';load()};
document.addEventListener('i18n:language-changed',load);

// ---- b150: chats list / messages / send ----
const CL={
uz:{chats:"Poof",search:"Chat qidirish",pick:"Chat tanlang",pickSub:"Chapdan chatni oching",write:"Xabar yozing...",noChats:"Chatlar topilmadi",noMsgs:"Xabarlar yo'q",saved:"Saqlangan xabarlar",you:"Siz",online:"onlayn",channel:"kanal",group:"guruh",bot:"bot",retry:"Qayta urinish",media:{photo:"Rasm",video:"Video",voice:"Ovozli xabar",audio:"Audio",file:"Fayl",sticker:"Stiker",location:"Joylashuv",contact:"Kontakt",poll:"So'rovnoma",dice:"Emoji",media:"Media"},service:"Xizmat xabari",not_linked:"Avval Poof akkauntni bog'lang",peer_invalid:"Chat topilmadi, ro'yxatni yangilang",chat_write_forbidden:"Bu chatga yozish mumkin emas",message_too_long:"Xabar juda uzun",message_empty:"Xabar bo'sh"},
ru:{chats:"Poof",search:"Поиск чата",pick:"Выберите чат",pickSub:"Откройте чат слева",write:"Напишите сообщение...",noChats:"Чаты не найдены",noMsgs:"Сообщений нет",saved:"Избранное",you:"Вы",online:"онлайн",channel:"канал",group:"группа",bot:"бот",retry:"Повторить",media:{photo:"Фото",video:"Видео",voice:"Голосовое сообщение",audio:"Аудио",file:"Файл",sticker:"Стикер",location:"Геолокация",contact:"Контакт",poll:"Опрос",dice:"Эмодзи",media:"Медиа"},service:"Служебное сообщение",not_linked:"Сначала подключите аккаунт Poof",peer_invalid:"Чат не найден, обновите список",chat_write_forbidden:"В этот чат писать нельзя",message_too_long:"Сообщение слишком длинное",message_empty:"Сообщение пустое"},
en:{chats:"Poof",search:"Search chats",pick:"Select a chat",pickSub:"Open a chat on the left",write:"Write a message...",noChats:"No chats found",noMsgs:"No messages",saved:"Saved Messages",you:"You",online:"online",channel:"channel",group:"group",bot:"bot",retry:"Retry",media:{photo:"Photo",video:"Video",voice:"Voice message",audio:"Audio",file:"File",sticker:"Sticker",location:"Location",contact:"Contact",poll:"Poll",dice:"Emoji",media:"Media"},service:"Service message",not_linked:"Link your Poof account first",peer_invalid:"Chat not found, refresh the list",chat_write_forbidden:"You cannot write in this chat",message_too_long:"Message is too long",message_empty:"Message is empty"}};
const cd=()=>CL[lang()]||CL.uz;

// b158 cache like Telegram: chats/messages render instantly from localStorage,
// then refresh in background. Errors never wipe cached content.
const TG_CACHE='clude-tg-cache-v1';
function tgCacheRead(){try{return JSON.parse(localStorage.getItem(TG_CACHE)||'null')}catch(_){return null}}
function tgCacheWrite(patch){try{const c=tgCacheRead()||{chats:[],msgs:{}};Object.assign(c,patch);c.at=Date.now();
const keys=Object.keys(c.msgs||{});if(keys.length>30)keys.slice(0,keys.length-30).forEach(k=>delete c.msgs[k]);
localStorage.setItem(TG_CACHE,JSON.stringify(c))}catch(_){}}
function tgCacheClear(){try{localStorage.removeItem(TG_CACHE)}catch(_){}}
function showCachedChats(){const c=tgCacheRead();if(!c||!c.chats||!c.chats.length)return false;
chats=c.chats;chatsLoaded=true;linked=true;document.body.classList.add('tg-linked');document.body.classList.remove('tg-checking');
tgChats.classList.add('open');ensureHead();tgChatSearch.placeholder=cd().search;tgMsgInput.placeholder=cd().write;renderChats();return true}
let chats=[],curPeer=null,curChat=null,chatsLoaded=false,msgTimer=null,lastMsgSig='';
const AVA_COLORS=['#229ED9','#34c759','#ff9500','#ff3b30','#0a84ff','#30b0c7','#64d2ff' ,'#00838f'];
function avaHtml(title,online,small){const t=String(title||'?').trim();const ini=t.split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()||'?';let h=0;for(const c of t)h=(h*31+c.charCodeAt(0))>>>0;const col=AVA_COLORS[h%AVA_COLORS.length];return '<div class="tg-ava" style="background:'+col+(small?';width:40px;height:40px;min-width:40px;font-size:14px':'')+'">'+esc(ini)+(online?'<span class="tg-online"></span>':'')+'</div>'}
function fmtDate(iso){if(!iso)return'';const dt=new Date(iso),now=new Date();const hm=dt.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});if(dt.toDateString()===now.toDateString())return hm;const y=new Date(now-864e5);if(dt.toDateString()===y.toDateString())return hm;return dt.toLocaleDateString([],{day:'2-digit',month:'2-digit',year:dt.getFullYear()!==now.getFullYear()?'2-digit':undefined})}
function lastText(c){const m=c.last;if(!m)return'';let t=m.text||(m.media?'['+(cd().media[m.media]||cd().media.media)+']':(m.service?cd().service:''));if(m.out)t=cd().you+': '+t;return t}
function chatTitle(c){return c.isSelf?cd().saved:c.title}
function renderChats(){const q=(tgChatSearch.value||'').toLowerCase();const list=chats.filter(c=>!q||chatTitle(c).toLowerCase().includes(q)||(c.username||'').toLowerCase().includes(q));
if(!list.length){tgChatRows.innerHTML='<div class="tg-empty">'+esc(cd().noChats)+'</div>';return}
tgChatRows.innerHTML=list.map(c=>'<div class="tg-row'+(c.peer===curPeer?' active':'')+'" data-peer="'+esc(c.peer)+'">'+avaHtml(chatTitle(c),c.online,false)+'<div class="tg-row-main"><div class="tg-row-top"><span class="tg-row-title">'+esc(chatTitle(c))+(c.verified?' <i class="fas fa-circle-check" style="color:#229ED9;font-size:12px"></i>':'')+(c.pinned?' <i class="fas fa-thumbtack" style="font-size:10px;color:var(--text-muted)"></i>':'')+'</span><span class="tg-row-date">'+esc(fmtDate(c.date))+'</span></div><div class="tg-row-top"><span class="tg-row-last" style="flex:1">'+esc(lastText(c))+'</span>'+(c.unread?'<span class="tg-unread">'+c.unread+'</span>':'')+'</div></div></div>').join('');
tgChatRows.querySelectorAll('.tg-row').forEach(r=>r.onclick=()=>openChat(r.dataset.peer))}
function chatErr(e){const code=e&&(e.code||e.message);return cd()[code]||errText(e)}
async function loadChats(){if(!linked){tgChats.classList.remove('open');return}
tgChats.classList.add('open');ensureHead();tgChatSearch.placeholder=cd().search;tgMsgInput.placeholder=cd().write;
if(!curChat){tgPaneTitle.textContent=cd().pick;tgPaneSub.textContent=cd().pickSub;tgMsgs.innerHTML='<div class="tg-empty"><img src="assets/poof-logo.svg?v=20261218b162" alt="Poof" style="width:72px;height:72px"></div>'}
if(!chatsLoaded)tgChatRows.innerHTML=Array(8).fill('<div class="tg-skel"><div style="width:55%"></div><div style="width:80%"></div></div>').join('');
let r=await tgReq('/api/telegram-account/chats?limit=60');
for(let i=0;i<2&&r&&r.success===false&&(r.status===502||r.status===503||r.status===0||r.timeout);i++){await new Promise(s=>setTimeout(s,800));r=await tgReq('/api/telegram-account/chats?limit=60')}
if(!r||r.success===false){if(chats.length){renderChats();ensureHead();return}tgChatRows.innerHTML='<div class="tg-empty">⚠ '+esc(chatErr(r))+'<br><br><button class="tg-btn tg-btn-ghost" id="tgChatsRetry" type="button">'+esc(cd().retry)+'</button></div>';const b=document.getElementById('tgChatsRetry');if(b)b.onclick=loadChats;ensureHead();return}
chats=r.chats||[];chatsLoaded=true;tgCacheWrite({chats});renderChats();ensureHead()}
function msgHtml(m){if(m.service&&!m.text)return '<div class="tg-service">'+esc(cd().service)+' · '+esc(fmtDate(m.date))+'</div>';
let body='';if(m.senderName&&!m.out)body+='<div class="tg-sender">'+esc(m.senderName)+'</div>';
const mi=m.mediaInfo;
if(mi&&(mi.kind==='photo'))body+='<div class="tg-media-ph"><i class="fas fa-image"></i> '+esc(cd().media.photo)+(mi.width?' · '+mi.width+'×'+mi.height:'')+'</div>';
else if(mi&&mi.kind==='video')body+='<div class="tg-media-ph"><i class="fas fa-video"></i> '+esc(cd().media.video)+(mi.duration?' · '+Math.floor(mi.duration/60)+':'+String(mi.duration%60).padStart(2,'0'):'')+'</div>';
else if(mi&&mi.kind==='sticker')body+='<div class="tg-media-ph"><i class="fas fa-face-smile"></i> '+esc(cd().media.sticker)+' '+esc(mi.alt||'')+'</div>';
else if(mi&&(mi.kind==='voice'||mi.kind==='audio')){const dur=mi.duration||0;body+='<div class="tg-media-ph"><i class="fas fa-microphone"></i> '+esc(cd().media[mi.kind])+(dur?' · '+Math.floor(dur/60)+':'+String(dur%60).padStart(2,'0'):'')+'</div>'}
else if(mi)body+='<div class="tg-media-ph"><i class="fas fa-paperclip"></i> '+esc(mi.fileName||cd().media[mi.kind]||cd().media.file)+'</div>';
else if(m.media)body+='<div><i class="fas fa-paperclip"></i> '+esc(cd().media[m.media]||cd().media.media)+'</div>';
if(m.text)body+='<div class="tg-text">'+esc(m.text)+'</div>';
body+='<div class="tg-time">'+esc(fmtDate(m.date))+(m.out?' ✓✓':'')+'</div>';
return '<div class="tg-bubble'+(m.out?' out':'')+'">'+body+'</div>'}
async function loadMessages(scroll){if(!curPeer)return;let r=null;
for(let i=0;i<3;i++){r=await tgReq('/api/telegram-account/chats/'+encodeURIComponent(curPeer)+'/messages?limit=40');
if(r&&r.success!==false)break;
if(!(r&&(r.status===502||r.status===503||r.status===504||r.status===0||r.timeout||r.networkError)))break;
await new Promise(s2=>setTimeout(s2,900))}
if(!r||r.success===false){if(!lastMsgSig)tgMsgs.innerHTML='<div class="tg-empty">⚠ '+esc(chatErr(r))+'<br><br><button class="tg-btn tg-btn-ghost" onclick="loadMessages(true)">'+esc(cd().retry)+'</button></div>';return}
const sig=(r.messages||[]).map(m=>m.id+':'+(m.text||'').length).join(',');
if(sig===lastMsgSig&&!scroll)return;lastMsgSig=sig;
const nearBottom=tgMsgs.scrollHeight-tgMsgs.scrollTop-tgMsgs.clientHeight<160;
tgMsgs.innerHTML=(r.messages&&r.messages.length)?r.messages.map(msgHtml).join(''):'<div class="tg-empty">'+esc(cd().noMsgs)+'</div>';
{const c=tgCacheRead()||{msgs:{}};c.msgs=c.msgs||{};c.msgs[curPeer]=r.messages||[];tgCacheWrite({msgs:c.msgs})}
if(scroll||nearBottom)tgMsgs.scrollTop=tgMsgs.scrollHeight}
async function openChat(peer){curPeer=peer;curChat=chats.find(c=>c.peer===peer)||null;renderChats();
tgChats.classList.add('chat-open');
if(curChat){tgPaneAva.innerHTML=avaHtml(chatTitle(curChat),curChat.online,true);tgPaneTitle.textContent=chatTitle(curChat);
tgPaneSub.textContent=curChat.online?cd().online:(curChat.username?'@'+curChat.username:(curChat.type==='channel'?cd().channel:curChat.type==='group'?cd().group:curChat.bot?cd().bot:''))}
tgComposer.style.display='flex';
{const c=tgCacheRead();const cm=c&&c.msgs&&c.msgs[peer];
tgMsgs.innerHTML=(cm&&cm.length)?cm.map(msgHtml).join(''):'<div class="tg-empty">'+esc(d().loading)+'</div>';
if(cm&&cm.length){lastMsgSig=cm.map(m=>m.id+':'+(m.text||'').length).join(',');tgMsgs.scrollTop=tgMsgs.scrollHeight}}
lastMsgSig='';await loadMessages(true);setTimeout(()=>tgMsgInput.focus(),50);
clearInterval(msgTimer);msgTimer=setInterval(()=>{if(curPeer&&!document.hidden)loadMessages(false)},15000)}
async function sendMsg(){const text=tgMsgInput.value.trim();if(!text||!curPeer)return;tgMsgSend.disabled=true;
const r=await tgPost('/api/telegram-account/chats/'+encodeURIComponent(curPeer)+'/messages',{text});
tgMsgSend.disabled=false;
if(!r||r.success===false){tgMsgs.insertAdjacentHTML('beforeend','<div class="tg-service">⚠ '+esc(chatErr(r))+'</div>');tgMsgs.scrollTop=tgMsgs.scrollHeight;return}
tgMsgInput.value='';tgMsgInput.style.height='auto';
if(r.message)tgMsgs.insertAdjacentHTML('beforeend',msgHtml(r.message));tgMsgs.scrollTop=tgMsgs.scrollHeight;
loadChats()}
tgMsgSend.onclick=sendMsg;
tgMsgInput.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMsg()}});
tgMsgInput.addEventListener('input',()=>{tgMsgInput.style.height='auto';tgMsgInput.style.height=Math.min(tgMsgInput.scrollHeight,120)+'px'});
tgChatSearch.addEventListener('input',renderChats);
tgChatBack.onclick=()=>tgChats.classList.remove('chat-open');
// Hook into existing load(): show chats once linked, hide on unlink.
const _load=load;load=async function(){await _load();if(linked)loadChats();else{tgCacheClear();tgChats.classList.remove('open','chat-open');chats=[];chatsLoaded=false;curPeer=null;curChat=null;clearInterval(msgTimer)}};

document.addEventListener('i18n:language-changed',()=>{if(linked){renderChats();tgChatsTitle.textContent=cd().chats;tgChatSearch.placeholder=cd().search;tgMsgInput.placeholder=cd().write}});
document.body.classList.toggle('tg-linked',!!linked);
const _load2=load;load=async function(){await _load2();document.body.classList.toggle('tg-linked',!!linked)};
tgUnlink2.onclick=()=>tgUnlink.click();
// b158: cached chats instantly (like Telegram), refresh in background.
showCachedChats();
load();
setInterval(()=>{if(linked&&!document.hidden)loadChats()},30000);
