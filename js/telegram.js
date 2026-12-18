// Telegram panel: phone -> login code -> optional 2FA password (MTProto).
const L = {
uz:{title:"Telegram akkauntni bog'lash",desc:"Telefon raqamingizni kiriting — Telegram ilovangizga (yoki SMS orqali) tasdiqlash kodi boradi. Kodni kiriting, akkaunt bog'lanadi.",phone:"Telefon raqam",send:"Kod yuborish",sending:"Yuborilmoqda...",code:"Tasdiqlash kodi",codeSent:"Kod yuborildi. Telegram ilovangizdagi kodni kiriting.",verify:"Tasdiqlash",checking:"Tekshirilmoqda...",pass:"Ikki bosqichli parol (2FA)",passHint:"Akkauntingizda 2FA yoqilgan — bulut parolingizni kiriting.",back:"Orqaga",resend:"Qayta yuborish",unlink:"Bog'lanishni uzish",refresh:"Yangilash",hint:"Kod 10 daqiqa amal qiladi. Sessiya serverda shifrlangan saqlanadi.",loading:"Yuklanmoqda...",not:"Hali bog'lanmagan",linked:"Bog'langan",err:"Xatolik yuz berdi",
setup:"⚠ Serverda TELEGRAM_API_ID va TELEGRAM_API_HASH sozlanmagan, shuning uchun kod yuborib bo'lmaydi.<br>Qadamlar: 1) my.telegram.org ga kiring → API development tools → ilova yarating, api_id va api_hash oling. 2) Render va Abasthan backend sozlamalariga TELEGRAM_API_ID va TELEGRAM_API_HASH env larini qo'shing. 3) Ikkala serverni qayta deploy qiling, keyin bu sahifani yangilang.",
e:{phone_invalid:"Telefon raqam noto'g'ri. Masalan: +998 90 123 45 67",code_invalid:"Kod noto'g'ri, qayta tekshirib kiriting.",code_expired:"Kod muddati tugadi. Qaytadan kod yuboring.",password_invalid:"Parol noto'g'ri.",too_many_attempts:"Urinishlar ko'p bo'ldi. Qaytadan kod yuboring.",api_not_configured:"Serverda TELEGRAM_API_ID/HASH sozlanmagan.",api_invalid:"Serverdagi Telegram API kalitlari mos emas (API_ID_INVALID). Render va Abasthan env larini tekshirish kerak.",flood_wait:"Juda ko'p urinish. Biroz kutib qayta urining.",session_expired:"Sessiya muddati tugadi. Qaytadan kod yuboring.",telegram_unavailable:"Telegram serveriga ulanib bo'lmadi. Birozdan keyin qayta urining.",server_unavailable:"Server vaqtincha javob bermadi (ikkinchi server tushgan bo'lishi mumkin). Qayta urining.",telegram_error:"Telegram xatosi. Qayta urining."}},
ru:{title:"Подключить аккаунт Telegram",desc:"Введите номер телефона — код подтверждения придёт в приложение Telegram (или по SMS). Введите код, и аккаунт подключится.",phone:"Номер телефона",send:"Отправить код",sending:"Отправка...",code:"Код подтверждения",codeSent:"Код отправлен. Введите код из приложения Telegram.",verify:"Подтвердить",checking:"Проверка...",pass:"Пароль двухэтапной проверки (2FA)",passHint:"В аккаунте включена 2FA — введите облачный пароль.",back:"Назад",resend:"Отправить снова",unlink:"Отключить",refresh:"Обновить",hint:"Код действует 10 минут. Сессия хранится на сервере в зашифрованном виде.",loading:"Загрузка...",not:"Ещё не подключено",linked:"Подключено",err:"Произошла ошибка",
setup:"⚠ На сервере не заданы TELEGRAM_API_ID и TELEGRAM_API_HASH, поэтому код отправить нельзя.<br>Шаги: 1) Зайдите на my.telegram.org → API development tools → создайте приложение, получите api_id и api_hash. 2) Добавьте env TELEGRAM_API_ID и TELEGRAM_API_HASH в настройки backend на Render и Abasthan. 3) Передеплойте оба сервера и обновите эту страницу.",
e:{phone_invalid:"Неверный номер телефона. Например: +998 90 123 45 67",code_invalid:"Неверный код, проверьте и введите снова.",code_expired:"Срок кода истёк. Отправьте код заново.",password_invalid:"Неверный пароль.",too_many_attempts:"Слишком много попыток. Отправьте код заново.",api_not_configured:"На сервере не заданы TELEGRAM_API_ID/HASH.",api_invalid:"Ключи Telegram API на сервере не совпадают (API_ID_INVALID). Нужно проверить env на Render и Abasthan.",flood_wait:"Слишком много попыток. Подождите и попробуйте снова.",session_expired:"Сессия истекла. Отправьте код заново.",telegram_unavailable:"Не удалось подключиться к серверу Telegram. Попробуйте позже.",server_unavailable:"Сервер временно не ответил. Попробуйте снова.",telegram_error:"Ошибка Telegram. Попробуйте снова."}},
en:{title:"Link your Telegram account",desc:"Enter your phone number — a confirmation code will arrive in your Telegram app (or by SMS). Enter the code and the account is linked.",phone:"Phone number",send:"Send code",sending:"Sending...",code:"Confirmation code",codeSent:"Code sent. Enter the code from your Telegram app.",verify:"Verify",checking:"Checking...",pass:"Two-step verification password (2FA)",passHint:"2FA is enabled on your account — enter your cloud password.",back:"Back",resend:"Resend code",unlink:"Unlink",refresh:"Refresh",hint:"The code is valid for 10 minutes. The session is stored encrypted on the server.",loading:"Loading...",not:"Not linked yet",linked:"Linked",err:"An error occurred",
setup:"⚠ TELEGRAM_API_ID and TELEGRAM_API_HASH are not set on the server, so a code cannot be sent.<br>Steps: 1) Go to my.telegram.org → API development tools → create an app and copy api_id and api_hash. 2) Add TELEGRAM_API_ID and TELEGRAM_API_HASH env vars to the backend settings on Render and Abasthan. 3) Redeploy both servers, then refresh this page.",
e:{phone_invalid:"Invalid phone number. Example: +998 90 123 45 67",code_invalid:"Wrong code, check it and try again.",code_expired:"The code expired. Send a new code.",password_invalid:"Wrong password.",too_many_attempts:"Too many attempts. Send a new code.",api_not_configured:"TELEGRAM_API_ID/HASH are not set on the server.",api_invalid:"Telegram API keys on the server do not match (API_ID_INVALID). Check the env vars on Render and Abasthan.",flood_wait:"Too many attempts. Wait a bit and try again.",session_expired:"Session expired. Send a new code.",telegram_unavailable:"Could not reach Telegram servers. Try again shortly.",server_unavailable:"Server temporarily unavailable. Try again.",telegram_error:"Telegram error. Try again."}}};
const lang=()=>{const x=localStorage.getItem('admin-language')||'uz';return L[x]?x:'uz'};
const d=()=>L[lang()];
let step='phone', configured=true, linked=false;
const COUNTRIES=[['998',"O'zbekiston"],['7','Qozog\'iston / Rossiya'],['996',"Qirg'iziston"],['992','Tojikiston'],['993','Turkmaniston'],['994','Ozarbayjon'],['90','Turkiya'],['971','BAA'],['82','Janubiy Koreya'],['86','Xitoy'],['91','Hindiston'],['44','Buyuk Britaniya'],['49','Germaniya'],['1','AQSH / Kanada']];
tgCountry.innerHTML=COUNTRIES.map(c=>'<option value="'+c[0]+'">+'+c[0]+' '+c[1]+'</option>').join('');
tgCountry.value=localStorage.getItem('tg-country-code')||'998';
tgCountry.onchange=()=>{localStorage.setItem('tg-country-code',tgCountry.value);tgPhone.focus()};
function localNumber(){let v=tgPhone.value.replace(/\D/g,'');const cc=tgCountry.value;if(v.startsWith(cc)&&v.length>cc.length+6)v=v.slice(cc.length);return v.replace(/^0+/,'')}
tgPhone.addEventListener('input',()=>{let v=localNumber().slice(0,15);if(tgCountry.value==='998')v=v.replace(/(\d{2})(\d{3})(\d{2})(\d{0,2})/,(m,a,b,c,d2)=>[a,b,c,d2].filter(Boolean).join(' '));tgPhone.value=v});
function esc(s){return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function showStep(s){step=s;tgPhoneStep.style.display=(!linked&&configured&&s==='phone')?'':'none';tgCodeStep.style.display=(!linked&&configured&&s==='code')?'':'none';tgPassStep.style.display=(!linked&&configured&&s==='password')?'':'none';tgSetup.style.display=configured?'none':'';tgSetupActions.style.display=configured?'none':'flex';tgLinkedActions.style.display=linked?'flex':'none'}
function tr(){const x=d();tgTitle.textContent=x.title;tgDesc.textContent=x.desc;tgPhoneLabel.textContent=x.phone;tgSendCode.textContent=x.send;tgCodeLabel.textContent=x.code;tgVerifyCode.textContent=x.verify;tgPassLabel.textContent=x.pass;tgVerifyPass.textContent=x.verify;tgBack1.textContent=x.back;tgBack2.textContent=x.back;tgResend.textContent=x.resend;tgUnlink.textContent=x.unlink;tgRefresh.textContent=x.refresh;tgRefresh2.textContent=x.refresh;tgHint.textContent=x.hint;tgSetup.innerHTML=x.setup;showStep(step)}
function errText(e){const x=d();if(!e)return x.err;
if(e.status===502||e.status===503||e.status===504||e.status===0||e.status===408||e.networkError||e.timeout)return x.e.server_unavailable;
const code=e.code||e.message;let t=x.e[code];
if(!t)return (e.detail&&e.detail!==code)?x.e.telegram_error+' ('+e.detail+')':(e.message&&e.message!=='Xatolik yuz berdi!'?e.message:x.e.telegram_error);
if(code==='flood_wait'&&e.seconds)t+=' ('+e.seconds+'s)';
if(code==='telegram_error'&&e.detail)t+=' ('+e.detail+')';
return t}
// LB may route to a down instance (502/503/timeout): retry, backend is idempotent.
async function tgPost(path,body){let r;for(let i=0;i<3;i++){r=await API.request(path,{method:'POST',body:JSON.stringify(body)},0,false);
if(!(r&&(r.status===502||r.status===503||r.status===504||r.status===0||r.status===408||r.networkError||r.timeout)))return r;
await new Promise(s2=>setTimeout(s2,800))}return r}
async function load(){tr();try{let r=await API.request('/api/telegram-account',{},0,false);
// LB may hit a backend instance whose env/deploy lags; retry a few times
// before declaring not-configured (other instance may already be ready).
for(let i=0;i<3&&r&&r.success&&!r.apiConfigured;i++){await new Promise(s=>setTimeout(s,700));const r2=await API.request('/api/telegram-account',{},0,false);if(r2&&r2.success)r=r2;if(r.apiConfigured)break}
configured=!!r.apiConfigured;linked=!!r.linked;
 if(linked){const a=r.account||{};tgStatus.innerHTML='✅ <b>'+d().linked+'</b>: '+esc([a.firstName,a.lastName].filter(Boolean).join(' '))+(a.username?' (@'+esc(a.username)+')':'')+(a.phone?' · '+esc(a.phone):'')}
 else{tgStatus.textContent='○ '+d().not;if(r.pendingStage)step=r.pendingStage}
 tr();
}catch(e){tgStatus.textContent=d().err}}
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
tgUnlink.onclick=async()=>{await API.request('/api/telegram-account',{method:'DELETE'},0,false);step='phone';load()};
tgRefresh.onclick=load;tgRefresh2.onclick=load;document.addEventListener('i18n:language-changed',load);load();

// ---- b150: chats list / messages / send ----
const CL={
uz:{chats:"Chatlar",search:"Chat qidirish",pick:"Chat tanlang",pickSub:"Chapdan chatni oching",write:"Xabar yozing...",noChats:"Chatlar topilmadi",noMsgs:"Xabarlar yo'q",saved:"Saqlangan xabarlar",you:"Siz",online:"onlayn",channel:"kanal",group:"guruh",bot:"bot",retry:"Qayta urinish",media:{photo:"Rasm",video:"Video",voice:"Ovozli xabar",audio:"Audio",file:"Fayl",sticker:"Stiker",location:"Joylashuv",contact:"Kontakt",poll:"So'rovnoma",dice:"Emoji",media:"Media"},service:"Xizmat xabari",not_linked:"Avval Telegram akkauntni bog'lang",peer_invalid:"Chat topilmadi, ro'yxatni yangilang",chat_write_forbidden:"Bu chatga yozish mumkin emas",message_too_long:"Xabar juda uzun",message_empty:"Xabar bo'sh"},
ru:{chats:"Чаты",search:"Поиск чата",pick:"Выберите чат",pickSub:"Откройте чат слева",write:"Напишите сообщение...",noChats:"Чаты не найдены",noMsgs:"Сообщений нет",saved:"Избранное",you:"Вы",online:"онлайн",channel:"канал",group:"группа",bot:"бот",retry:"Повторить",media:{photo:"Фото",video:"Видео",voice:"Голосовое сообщение",audio:"Аудио",file:"Файл",sticker:"Стикер",location:"Геолокация",contact:"Контакт",poll:"Опрос",dice:"Эмодзи",media:"Медиа"},service:"Служебное сообщение",not_linked:"Сначала подключите аккаунт Telegram",peer_invalid:"Чат не найден, обновите список",chat_write_forbidden:"В этот чат писать нельзя",message_too_long:"Сообщение слишком длинное",message_empty:"Сообщение пустое"},
en:{chats:"Chats",search:"Search chats",pick:"Select a chat",pickSub:"Open a chat on the left",write:"Write a message...",noChats:"No chats found",noMsgs:"No messages",saved:"Saved Messages",you:"You",online:"online",channel:"channel",group:"group",bot:"bot",retry:"Retry",media:{photo:"Photo",video:"Video",voice:"Voice message",audio:"Audio",file:"File",sticker:"Sticker",location:"Location",contact:"Contact",poll:"Poll",dice:"Emoji",media:"Media"},service:"Service message",not_linked:"Link your Telegram account first",peer_invalid:"Chat not found, refresh the list",chat_write_forbidden:"You cannot write in this chat",message_too_long:"Message is too long",message_empty:"Message is empty"}};
const cd=()=>CL[lang()]||CL.uz;
let chats=[],curPeer=null,curChat=null,chatsLoaded=false,msgTimer=null,lastMsgSig='';
const AVA_COLORS=['#229ED9','#34c759','#ff9500','#ff3b30','#0a84ff','#30b0c7','#64d2ff' ,'#00838f'];
const mediaSrc=u=>u?((window.__API_BASE_URL__||'')+u):null;
function avaHtml(title,online,small,avatarUrl){const ini0=String(title||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()||'?';if(avatarUrl)return '<div class="tg-ava tg-ava-load" title="Rasmni yuklash" data-ava="'+esc(mediaSrc(avatarUrl))+'" style="background:#229ED9;cursor:pointer'+(small?';width:40px;height:40px;min-width:40px;font-size:14px':'')+'">'+esc(ini0)+(online?'<span class="tg-online"></span>':'')+'</div>';const t=String(title||'?').trim();const ini=t.split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()||'?';let h=0;for(const c of t)h=(h*31+c.charCodeAt(0))>>>0;const col=AVA_COLORS[h%AVA_COLORS.length];return '<div class="tg-ava" style="background:'+col+(small?';width:40px;height:40px;min-width:40px;font-size:14px':'')+'">'+esc(ini)+(online?'<span class="tg-online"></span>':'')+'</div>'}
function fmtDate(iso){if(!iso)return'';const dt=new Date(iso),now=new Date();const hm=dt.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});if(dt.toDateString()===now.toDateString())return hm;const y=new Date(now-864e5);if(dt.toDateString()===y.toDateString())return hm;return dt.toLocaleDateString([],{day:'2-digit',month:'2-digit',year:dt.getFullYear()!==now.getFullYear()?'2-digit':undefined})}
function lastText(c){const m=c.last;if(!m)return'';let t=m.text||(m.media?'['+(cd().media[m.media]||cd().media.media)+']':(m.service?cd().service:''));if(m.out)t=cd().you+': '+t;return t}
function chatTitle(c){return c.isSelf?cd().saved:c.title}
function renderChats(){const q=(tgChatSearch.value||'').toLowerCase();const list=chats.filter(c=>!q||chatTitle(c).toLowerCase().includes(q)||(c.username||'').toLowerCase().includes(q));
if(!list.length){tgChatRows.innerHTML='<div class="tg-empty">'+esc(cd().noChats)+'</div>';return}
tgChatRows.innerHTML=list.map(c=>'<div class="tg-row'+(c.peer===curPeer?' active':'')+'" data-peer="'+esc(c.peer)+'">'+avaHtml(chatTitle(c),c.online,false,c.avatarUrl)+'<div class="tg-row-main"><div class="tg-row-top"><span class="tg-row-title">'+esc(chatTitle(c))+(c.verified?' <i class="fas fa-circle-check" style="color:#229ED9;font-size:12px"></i>':'')+(c.pinned?' <i class="fas fa-thumbtack" style="font-size:10px;color:var(--text-muted)"></i>':'')+'</span><span class="tg-row-date">'+esc(fmtDate(c.date))+'</span></div><div class="tg-row-top"><span class="tg-row-last" style="flex:1">'+esc(lastText(c))+'</span>'+(c.unread?'<span class="tg-unread">'+c.unread+'</span>':'')+'</div></div></div>').join('');
tgChatRows.querySelectorAll('.tg-row').forEach(r=>r.onclick=()=>openChat(r.dataset.peer))}
function chatErr(e){const code=e&&(e.code||e.message);return cd()[code]||errText(e)}
async function loadChats(){if(!linked){tgChats.classList.remove('open');return}
tgChats.classList.add('open');tgChatsTitle.textContent=cd().chats;tgChatSearch.placeholder=cd().search;tgMsgInput.placeholder=cd().write;
if(!curChat){tgPaneTitle.textContent=cd().pick;tgPaneSub.textContent=cd().pickSub;tgMsgs.innerHTML='<div class="tg-empty"><i class="fab fa-telegram" style="font-size:44px;color:#229ED9"></i></div>'}
if(!chatsLoaded)tgChatRows.innerHTML=Array(8).fill('<div class="tg-skel"><div style="width:55%"></div><div style="width:80%"></div></div>').join('');
let r=await API.request('/api/telegram-account/chats?limit=60',{},0,false);
for(let i=0;i<2&&r&&r.success===false&&(r.status===502||r.status===503||r.status===0||r.timeout);i++){await new Promise(s=>setTimeout(s,800));r=await API.request('/api/telegram-account/chats?limit=60',{},0,false)}
if(!r||r.success===false){tgChatRows.innerHTML='<div class="tg-empty">⚠ '+esc(chatErr(r))+'<br><br><button class="tg-btn tg-btn-ghost" id="tgChatsRetry" type="button">'+esc(cd().retry)+'</button></div>';const b=document.getElementById('tgChatsRetry');if(b)b.onclick=loadChats;return}
chats=r.chats||[];chatsLoaded=true;renderChats()}
function msgHtml(m){if(m.service&&!m.text)return '<div class="tg-service">'+esc(cd().service)+' · '+esc(fmtDate(m.date))+'</div>';
let body='';if(m.senderName&&!m.out)body+='<div class="tg-sender">'+esc(m.senderName)+'</div>';
const mi=m.mediaInfo;
if(mi&&(mi.kind==='photo'))body+='<button type="button" class="tg-media-ph" data-kind="photo" data-thumb="'+esc(mediaSrc(mi.thumbUrl))+'" data-full="'+esc(mediaSrc(mi.url))+'"><i class="fas fa-image"></i> '+esc(cd().media.photo)+(mi.width?' · '+mi.width+'×'+mi.height:'')+'</button>';
else if(mi&&mi.kind==='video')body+='<button type="button" class="tg-media-ph" data-kind="video" data-thumb="'+esc(mediaSrc(mi.thumbUrl))+'" data-full="'+esc(mediaSrc(mi.url))+'"><i class="fas fa-play"></i> '+esc(cd().media.video)+(mi.duration?' · '+Math.floor(mi.duration/60)+':'+String(mi.duration%60).padStart(2,'0'):'')+(mi.size?' · '+(mi.size>1048576?(mi.size/1048576).toFixed(1)+' MB':Math.round(mi.size/1024)+' KB'):'')+'</button>';
else if(mi&&mi.kind==='sticker')body+='<button type="button" class="tg-media-ph" data-kind="sticker" data-full="'+esc(mediaSrc(mi.url))+'"><i class="fas fa-face-smile"></i> '+esc(cd().media.sticker)+' '+esc(mi.alt||'')+'</button>';
else if(mi&&(mi.kind==='voice'||mi.kind==='audio')){const dur=mi.duration||0;body+='<div class="tg-voice" data-src="'+esc(mediaSrc(mi.url))+'" data-dur="'+dur+'"><button type="button" class="tg-voice-btn"><i class="fas fa-play"></i></button><div class="tg-voice-main"><div class="tg-voice-bars">'+Array.from({length:28},(_,i)=>'<span style="height:'+(6+((i*37)%18))+'px"></span>').join('')+'</div><div class="tg-voice-time">'+esc(cd().media[mi.kind])+(dur?' · '+Math.floor(dur/60)+':'+String(dur%60).padStart(2,'0'):'')+'</div></div></div>'}
else if(mi)body+='<a class="tg-file" href="'+esc(mediaSrc(mi.url))+'" target="_blank" rel="noopener"><i class="fas fa-file-arrow-down"></i><span>'+esc(mi.fileName||cd().media[mi.kind]||cd().media.file)+(mi.size?'<br><small>'+(mi.size>1048576?(mi.size/1048576).toFixed(1)+' MB':Math.round(mi.size/1024)+' KB')+'</small>':'')+'</span></a>';
else if(m.media)body+='<div><i class="fas fa-paperclip"></i> '+esc(cd().media[m.media]||cd().media.media)+'</div>';
if(m.text)body+='<div class="tg-text">'+esc(m.text)+'</div>';
body+='<div class="tg-time">'+esc(fmtDate(m.date))+(m.out?' ✓✓':'')+'</div>';
return '<div class="tg-bubble'+(m.out?' out':'')+'">'+body+'</div>'}
async function loadMessages(scroll){if(!curPeer)return;let r=null;
for(let i=0;i<3;i++){r=await API.request('/api/telegram-account/chats/'+encodeURIComponent(curPeer)+'/messages?limit=40',{},0,false);
if(r&&r.success!==false)break;
if(!(r&&(r.status===502||r.status===503||r.status===504||r.status===0||r.timeout||r.networkError)))break;
await new Promise(s2=>setTimeout(s2,900))}
if(!r||r.success===false){if(!lastMsgSig)tgMsgs.innerHTML='<div class="tg-empty">⚠ '+esc(chatErr(r))+'<br><br><button class="tg-btn tg-btn-ghost" onclick="loadMessages(true)">'+esc(cd().retry)+'</button></div>';return}
const sig=(r.messages||[]).map(m=>m.id+':'+(m.text||'').length).join(',');
if(sig===lastMsgSig&&!scroll)return;lastMsgSig=sig;
const nearBottom=tgMsgs.scrollHeight-tgMsgs.scrollTop-tgMsgs.clientHeight<160;
tgMsgs.innerHTML=(r.messages&&r.messages.length)?r.messages.map(msgHtml).join(''):'<div class="tg-empty">'+esc(cd().noMsgs)+'</div>';
if(scroll||nearBottom)tgMsgs.scrollTop=tgMsgs.scrollHeight}
async function openChat(peer){curPeer=peer;curChat=chats.find(c=>c.peer===peer)||null;renderChats();
tgChats.classList.add('chat-open');
if(curChat){tgPaneAva.innerHTML=avaHtml(chatTitle(curChat),curChat.online,true,curChat.avatarUrl);tgPaneTitle.textContent=chatTitle(curChat);
tgPaneSub.textContent=curChat.online?cd().online:(curChat.username?'@'+curChat.username:(curChat.type==='channel'?cd().channel:curChat.type==='group'?cd().group:curChat.bot?cd().bot:''))}
tgComposer.style.display='flex';tgMsgs.innerHTML='<div class="tg-empty">'+esc(d().loading)+'</div>';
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
tgChatsRefresh.onclick=()=>{loadChats();if(curPeer)loadMessages(false)};
tgChatBack.onclick=()=>tgChats.classList.remove('chat-open');
// Hook into existing load(): show chats once linked, hide on unlink.
const _load=load;load=async function(){await _load();if(linked)loadChats();else{tgChats.classList.remove('open','chat-open');chats=[];chatsLoaded=false;curPeer=null;curChat=null;clearInterval(msgTimer)}};
tgRefresh.onclick=load;tgRefresh2.onclick=load;
document.addEventListener('i18n:language-changed',()=>{if(linked){renderChats();tgChatsTitle.textContent=cd().chats;tgChatSearch.placeholder=cd().search;tgMsgInput.placeholder=cd().write}});
document.body.classList.toggle('tg-linked',!!linked);
const _load2=load;load=async function(){await _load2();document.body.classList.toggle('tg-linked',!!linked)};
tgLogoutBtn.onclick=()=>{const b=document.getElementById('logoutBtn');if(b)b.click()};
tgUnlink2.onclick=()=>tgUnlink.click();
tgMsgs.addEventListener('click',e=>{const img=e.target.closest('.tg-media img[data-full]');if(!img)return;tgLightbox.innerHTML='<img src="'+img.dataset.full+'" alt="">';tgLightbox.classList.add('open')});
tgLightbox.onclick=()=>{tgLightbox.classList.remove('open');tgLightbox.innerHTML=''};
// b153: text only — media/avatar load ONLY on click
document.addEventListener('click',e=>{
const av=e.target.closest('.tg-ava-load');
if(av){e.stopPropagation();const url=av.dataset.ava;av.classList.remove('tg-ava-load');av.innerHTML='<i class="fas fa-spinner fa-spin"></i>';
const img=new Image();img.onload=()=>{av.innerHTML='';img.alt='';av.appendChild(img)};img.onerror=()=>{av.innerHTML='<i class="fas fa-user"></i>'};img.src=url;return}
const ph=e.target.closest('.tg-media-ph');if(!ph)return;
const kind=ph.dataset.kind,full=ph.dataset.full,thumb=ph.dataset.thumb;
ph.outerHTML=kind==='video'
?'<div class="tg-media"><video controls autoplay playsinline preload="auto" '+(thumb?'poster="'+thumb+'" ':'')+'src="'+full+'"></video></div>'
:kind==='sticker'?'<img class="tg-sticker" src="'+full+'" alt="">'
:'<div class="tg-media"><img src="'+(thumb||full)+'" data-full="'+full+'" alt=""></div>';
});
let curAudio=null,curVoiceEl=null;
tgMsgs.addEventListener('click',e=>{const v=e.target.closest('.tg-voice');if(!v)return;const btn=v.querySelector('.tg-voice-btn i');
if(curVoiceEl===v&&curAudio){if(curAudio.paused){curAudio.play();btn.className='fas fa-pause'}else{curAudio.pause();btn.className='fas fa-play'}return}
if(curAudio){curAudio.pause();if(curVoiceEl)curVoiceEl.querySelector('.tg-voice-btn i').className='fas fa-play'}
curVoiceEl=v;curAudio=new Audio(v.dataset.src);curAudio.preload='auto';
const bars=v.querySelectorAll('.tg-voice-bars span'),timeEl=v.querySelector('.tg-voice-time');
curAudio.ontimeupdate=()=>{const d=curAudio.duration||Number(v.dataset.dur)||0;if(d){const n=Math.round(bars.length*curAudio.currentTime/d);bars.forEach((b,i)=>b.classList.toggle('on',i<n));timeEl.textContent=Math.floor(curAudio.currentTime/60)+':'+String(Math.floor(curAudio.currentTime%60)).padStart(2,'0')+' / '+Math.floor(d/60)+':'+String(Math.floor(d%60)).padStart(2,'0')}};
curAudio.onended=()=>{btn.className='fas fa-play';bars.forEach(b=>b.classList.remove('on'))};
curAudio.onerror=()=>{btn.className='fas fa-play';timeEl.textContent='⚠ '+esc(cd().retry)};
curAudio.play().then(()=>btn.className='fas fa-pause').catch(()=>{btn.className='fas fa-play'})});
load(); // re-run through hook so chats open when already linked
