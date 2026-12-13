/* Authenticated coworker mail; independent of the old public magazine. */
(function(){
'use strict';
const $=id=>document.getElementById(id),db=()=>supabaseClient,T=n=>db().from('beauty_mail_'+n);
const Q=async p=>{const {data,error}=await p;if(error)throw error;return data;};
const N=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
let root,head,main,form,input,notice,quote,me,room,people=[],rooms=[],rows=[],reply=null,poll=null,epoch=0,renderSig='',busy=false,video=false,call=null,peer=null,stream=null,connections=new Map(),callBox=null,callMedia=null,ringCtx=null,ringTimer=null,ringMode='',ignored=new Set(),invite=null,callBusy=false,backgroundBusy=false,callSyncBusy=false;
const label=id=>people.find(p=>p.user_id===id)?.display_name||'زميل';
const roomTitle=r=>r.kind==='group'?(r.title||'مجموعة'):label(r.members.find(x=>x!==me.user_id));
const error=e=>{console.error('Coworker mail',e);if(notice)notice.textContent=e?.message||String(e);};
const safe=f=>async(...args)=>{try{await f(...args);}catch(e){error(e);}};
const B=(text,fn,cls='',title=text)=>{const b=N('button',cls,text);b.type='button';b.title=title;b.setAttribute('aria-label',title);b.onclick=safe(fn);return b;};
function time(t){const d=new Date(t);if(!Number.isFinite(+d))return '';const opts={hour:'2-digit',minute:'2-digit'};if(d.toDateString()!==new Date().toDateString())Object.assign(opts,{day:'numeric',month:'short',year:'numeric'});return d.toLocaleString('ar-EG',opts);}
let mailVisitors=[],mailSearch='',mailFilter='all',mailSummaries=new Map(),cacheUid='',listLoading=false;const mediaUrls=new Map();let recording=null,recordPending=false,recordBar,mediaPanel;
function makeMailNavigation(){
 const bar=N('nav','beauty-neon-nav bm-neon-nav');
 const items=[
  ['messages','الرسائل','<path d="M21 11.5a8.4 8.4 0 0 1-8.8 8 9.8 9.8 0 0 1-3.6-.7L4 21l1.2-4A7.4 7.4 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5Z"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',()=>{if(room)showList();}],
  ['notifications','التنبيهات','<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',()=>{close();if(root.style.display==='none')handleNotificationClick();}],
  ['colleagues','الزملاء','<circle cx="12" cy="7" r="3"/><path d="M6 21v-3a6 6 0 0 1 12 0v3ZM4 7a2.5 2.5 0 1 0 0 5m16-5a2.5 2.5 0 1 1 0 5M2 20v-3a4 4 0 0 1 3-4m17 7v-3a4 4 0 0 0-3-4"/>',()=>{close();if(root.style.display==='none')toggleVisitorsSidebar();}]
 ];
 for(const [key,label,path,fn] of items){const b=B('',fn,'neon-nav-item'+(key==='messages'?' active':''),label);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg><span>'+label+'</span>';bar.append(b);}
 return bar;
}
function make(){
 if(root?.isConnected)return;
 const css=N('style');css.textContent='#bm-root{position:fixed;inset:0;z-index:18000;display:none;flex-direction:column;background:#101112;color:#eee;direction:rtl;height:100dvh;padding-bottom:env(safe-area-inset-bottom);font-family:Tajawal,Arial,sans-serif}#bm-root *{box-sizing:border-box}#bm-root button,.bm-call button{font:inherit;cursor:pointer;border:1px solid #474137;background:#232426;color:#e2c88e;border-radius:9px;padding:7px 10px;min-height:36px}#bm-root button.danger,.bm-call .danger{color:#ff8989}#bm-root input{font:inherit;color:#fff;background:#222426;border:1px solid #514a3d;border-radius:10px;padding:10px;min-width:0}#bm-root h3{margin:0;color:#e2c88e;font-size:16px}#bm-root .bm-head,#bm-root form.bm-compose{display:flex;align-items:center;gap:6px;padding:9px;background:#1b1c1e;border-bottom:1px solid #36332e;flex-shrink:0}#bm-root .bm-head h3{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#bm-root .bm-main{flex:1;min-height:0;overflow:auto;width:100%;max-width:740px;margin:0 auto;padding:12px}#bm-root .bm-row{display:flex;gap:7px;align-items:center;border-bottom:1px solid #36332e;padding:9px 0}#bm-root .bm-row>button:first-child{flex:1;text-align:right;border:0;background:transparent}#bm-root .bm-bubble{position:relative;background:#292b2d;color:#eee;border-radius:16px;padding:10px 12px;max-width:81%;width:fit-content;margin:12px 0;overflow-wrap:anywhere;white-space:pre-wrap;touch-action:pan-y;-webkit-touch-callout:none;user-select:none}#bm-root .bm-mine{background:#d8bd83;color:#201b12;margin-right:auto}#bm-root .bm-meta{font-size:10px;font-weight:300;opacity:.8;text-align:left;margin-top:5px}#bm-root .bm-quote{border-inline-start:3px solid #a48b54;padding:5px 8px;font-size:12px;margin-bottom:6px;cursor:pointer}#bm-root .bm-emoji{position:absolute;z-index:2;bottom:100%;inset-inline-start:0;background:#222426;border:1px solid #61543e;border-radius:15px;padding:5px;display:flex;flex-wrap:wrap;width:max-content;max-width:min(85vw,330px);box-shadow:0 6px 18px #0008}#bm-root .bm-emoji button{border:0;padding:4px 6px;min-width:30px}#bm-root .bm-compose input{flex:1;font-size:16px}#bm-root .bm-notice{color:#d8bd83;font-size:12px;padding:5px 12px}#bm-root .bm-notice:empty{display:none}#bm-root .bm-reply{display:flex;align-items:center;gap:8px;background:#29251f;color:#d8bd83;padding:8px 12px;font-size:12px}#bm-root .bm-login{display:grid;gap:12px;max-width:420px;margin:25px auto;padding:14px}#bm-root .bm-login p{font-size:13px;color:#aaa;line-height:1.6}#bm-root [hidden]{display:none!important}.bm-call{position:fixed;inset:0;z-index:25000;background:#101112f5;color:#eee;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:14px;padding:18px;direction:rtl}.bm-call .media{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:700px}.bm-call video{width:min(43vw,240px);max-height:180px;background:#000;border-radius:10px}';document.head.append(css);const directoryCss=N('style');directoryCss.textContent='#bm-root{--mail-gold:#d8bd83;background:#121314}#bm-root .bm-directory-tools{display:flex;gap:8px;margin:4px 0 20px}#bm-root .bm-directory-tools input{flex:1;border-color:#333;background:#202122}#bm-root .bm-new-group{font-size:22px;padding:3px 12px;border-color:#5b503b}#bm-root .bm-directory-title{margin:0 4px 12px;color:#eee}#bm-root .bm-contact-line{display:flex;align-items:center;gap:6px;border-bottom:1px solid #2e2e30;padding:7px 0}#bm-root .bm-contact-button{display:flex;align-items:center;text-align:right;gap:12px;flex:1;border:none;background:transparent;color:#eee;padding:7px 4px;min-width:0}#bm-root .bm-contact-avatar{position:relative;width:47px;height:47px;flex:none;display:grid;place-items:center;border-radius:50%;background:linear-gradient(135deg,#65596a,#383139);color:#f5eee3;font-size:19px;border:1px solid #645b52}#bm-root .bm-contact-avatar img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%}#bm-root .bm-contact-dot{position:absolute;bottom:0;left:0;width:12px;height:12px;border:2px solid #151515;background:#58c698;border-radius:50%}#bm-root .bm-contact-info{display:grid;gap:4px;min-width:0}#bm-root .bm-contact-info b{font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#bm-root .bm-contact-info small{font-size:11px;font-weight:300;color:#9a9a9a}#bm-root .bm-contact-info .bm-contact-online{color:#61c69b}#bm-root .bm-contact-menu{border:0;background:transparent;color:#aaa;font-size:20px}#bm-root .bm-contact-arrow{color:#aaa;font-size:22px;padding:0 9px}#bm-root .bm-empty{color:#999;padding:20px;text-align:center}';document.head.append(directoryCss);const luxe=N('style');luxe.textContent=`
#bm-root{background:#101111!important;color:#eee}
#bm-root .bm-head{padding:12px 10px!important;background:#151515!important;border-bottom:1px solid #7b643e!important;box-shadow:0 2px 8px #b7995522;min-height:65px}
#bm-root .bm-header-title{flex:1;min-width:0}#bm-root .bm-header-title h3{font-size:18px;color:#f6f0e6!important}#bm-root .bm-header-title small{display:block;font-size:11px;margin-top:3px;color:#aaa}
#bm-root .bm-header-title .bm-contact-online{color:#5cc88e}#bm-root .bm-head .bm-contact-avatar{width:40px;height:40px}#bm-root .bm-header-icon,#bm-root .bm-back{border:none;background:transparent;color:#eee;font-size:24px;min-width:32px;padding:4px}#bm-root .bm-header-icon svg{width:21px;height:21px}
#bm-root .bm-main{background:#101111!important;padding:12px 12px 18px}
#bm-root .bm-directory-tools{margin:5px 0 12px}#bm-root .bm-directory-tools input{border-radius:17px;background:#202020;border-color:#444;font-size:14px}
#bm-root .bm-mail-filters{display:flex;gap:7px;margin:0 0 16px;flex-wrap:wrap}#bm-root .bm-mail-filters button{font-size:12px;border-radius:20px;background:#191919;color:#ddd;border-color:#45423c;padding:5px 13px;min-height:31px}#bm-root .bm-mail-filters .active{color:#20180b;background:linear-gradient(135deg,#f1d69b,#b28d49);border-color:#e0c38b}
#bm-root .bm-contact-line{border:1px solid #2c2b28;border-radius:16px;background:linear-gradient(120deg,#1c1c1c,#161616);padding:5px 8px;margin-bottom:7px;gap:3px}
#bm-root .bm-unread-row{border-color:#b79a62;box-shadow:0 0 9px #c3a2642a}
#bm-root .bm-contact-info{flex:1;gap:4px}#bm-root .bm-contact-info b{font-size:15px;font-weight:700}#bm-root .bm-last-message{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px!important;color:#c4bfb5!important}
#bm-root .bm-contact-side{display:grid;justify-items:center;gap:5px;min-width:42px;color:#b8b3a9;font-size:10px}#bm-root .bm-unread-count{background:#dfc28a;color:#21180a;border-radius:50%;min-width:20px;padding:3px;text-align:center;font-size:11px}
#bm-root .bm-bottom-nav{display:flex;align-items:center;justify-content:space-around;border-bottom:1px solid #4b4030;background:#191a1b;padding:calc(7px + env(safe-area-inset-top)) 6px 7px;flex-shrink:0;width:100%}
#bm-root .bm-bottom-nav button{position:relative;flex:1;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:5px;min-width:0;border:0;background:transparent;color:#a9aaa8;padding:0;font-size:11px;border-radius:0;line-height:1.3;min-height:55px}
#bm-root .bm-bottom-nav svg{box-sizing:content-box;width:22px;height:22px;padding:5px 10px;border-radius:11px}#bm-root .bm-bottom-nav .active{color:#d8bd83}#bm-root .bm-bottom-nav .active svg{background:#423823}
#bm-root .bm-nav-count{position:absolute;top:1px;left:calc(50% + 7px);min-width:17px;height:17px;background:#d2b16d;color:#21180a;border-radius:9px;padding:1px 4px;font-size:10px;font-weight:700}#bm-root.bm-thread .bm-bottom-nav{display:flex}#bm-root .bm-date-separator{width:fit-content;margin:10px auto 18px;padding:6px 13px;border:1px solid #3c3933;background:#202020;border-radius:20px;color:#bab5aa;font-size:11px}
#bm-root .bm-bubble{background:linear-gradient(145deg,#282828,#1f1f1f);border:1px solid #313131;color:#f1eee9;max-width:81%;padding:11px 13px;border-radius:16px 16px 4px 16px;line-height:1.6;font-size:15px}
#bm-root .bm-mine{background:linear-gradient(135deg,#6e5938,#393023);color:#f5ebd5;border:1px solid #a78b59;border-radius:16px 16px 16px 4px;box-shadow:inset 0 0 10px #d5bd8925}
#bm-root .bm-meta{font-size:10px!important;color:#c9c0b1;font-weight:300}#bm-root .bm-read-ticks{display:inline-flex;vertical-align:middle;align-items:center;justify-content:center;margin-inline-start:4px;color:#a6a6a6;opacity:1;direction:ltr;width:24px;height:18px;border-radius:4px}#bm-root .bm-read-ticks svg{width:22px;height:16px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}#bm-root .bm-ticks-delivered{color:#080808;background:#d8bd83}#bm-root .bm-ticks-read{color:#45a7ff}#bm-root form.bm-compose{gap:6px;background:#141414!important;border-top:1px solid #3b3933;padding:9px 10px calc(9px + env(safe-area-inset-bottom))!important}
#bm-root .bm-compose input{border-radius:23px;background:#242424;border:1px solid #444;padding:10px 13px;min-width:0}#bm-root .bm-send{background:linear-gradient(135deg,#f0d9a4,#bb9652);color:#241b0e;border:1px solid #d0ad6d;border-radius:50%;width:40px;height:40px;padding:0;font-size:19px}#bm-root .bm-compose-emoticon{border:0;background:transparent;color:#d8cbb5;font-size:22px;padding:4px}#bm-root .bm-compose-emoji{display:flex;gap:5px;flex-wrap:wrap}
`;document.head.append(luxe);const mediaCss=N('style');mediaCss.textContent=`#bm-root .bm-media-plus,#bm-root .bm-mic{flex:none;width:32px;min-height:36px;padding:3px;border:0;background:transparent;color:#d8bd83;font-size:24px}#bm-root .bm-mic svg{width:22px;height:22px;vertical-align:middle}#bm-root .bm-compose{gap:4px!important}#bm-root .bm-compose input{width:0;flex:1;padding:9px 10px}#bm-root .bm-media-panel,#bm-root .bm-record-bar{flex-shrink:0;background:#1d1d1e;border-top:1px solid #514733;padding:9px;display:flex;justify-content:center;gap:7px;flex-wrap:wrap}#bm-root .bm-media-panel button{flex:1;font-size:12px;min-width:65px}#bm-root .bm-record-bar{align-items:center;color:#f19e91}#bm-root .bm-record-bar span{flex:1}#bm-root .bm-sticker-tabs{display:flex;gap:6px;overflow:auto}#bm-root .bm-sticker-tabs button{white-space:nowrap;min-width:max-content;font-size:12px}#bm-root .bm-sticker-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}#bm-root .bm-sticker-grid button{padding:4px;border:0;background:#292929}#bm-root .bm-sticker-grid img{display:block;width:100%;aspect-ratio:1;object-fit:contain}#bm-root .bm-attachment{display:block;max-width:100%;width:min(245px,61vw);border-radius:10px;object-fit:contain;max-height:330px}#bm-root .bm-sticker-image{display:block;width:130px;height:130px;object-fit:contain}#bm-root .bm-attachment-audio{width:min(245px,61vw);max-width:100%;height:42px;display:block}#bm-root .bm-media-placeholder{min-width:110px;font-size:12px;color:#ddd}#bm-root .bm-bubble:has(audio),#bm-root .bm-bubble:has(video){touch-action:auto}#bm-root .bm-send{flex:none}#bm-root .bm-media-view{position:fixed;inset:0;z-index:19000;background:#000e;display:grid;place-items:center;padding:15px}#bm-root .bm-media-view img{max-width:95vw;max-height:85dvh;object-fit:contain}#bm-root .bm-media-view button{position:absolute;top:12px;left:12px}`;document.head.append(mediaCss);const actionCss=N('style');actionCss.textContent=` #bm-root .bm-action-menu{position:fixed!important;top:auto;right:10px!important;left:auto!important;bottom:auto!important;z-index:19001;width:min(320px,calc(100vw - 18px));max-width:calc(100vw - 18px);max-height:calc(100dvh - 18px);overflow:auto;display:flex;flex-direction:column;gap:7px;padding:8px;background:#242424;border:1px solid #9c8052;border-radius:15px;box-shadow:0 8px 26px #000b;animation:bmMenuIn .16s ease-out;direction:rtl}#bm-root .bm-action-reactions,#bm-root .bm-action-buttons{display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap}#bm-root .bm-action-menu button{font-size:13px;padding:6px 9px;border:1px solid #484033;border-radius:9px;background:#302b23;color:#e4c993}#bm-root .bm-action-reactions button{font-size:20px;padding:4px;flex:1;border:0;background:transparent}#bm-root .bm-action-menu .danger{color:#ff9999;border-color:#6b4343}#bm-root .bm-edit-text{width:100%;min-height:100px;max-height:40dvh;resize:vertical;background:#151515;border:1px solid #756447;border-radius:12px;color:#eee;padding:12px;font:inherit;font-size:16px;direction:auto}@keyframes bmMenuIn{from{opacity:0}to{opacity:1}}#bm-root .bm-own-actions{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:6px;padding-top:4px;border-top:1px solid #d8bd8333}#bm-root .bm-own-actions button{display:inline-flex;align-items:center;gap:4px;min-height:29px;padding:3px 5px;font-size:11px;line-height:1.3;background:transparent;border:0;color:#e6cf9e;border-radius:6px;opacity:1}#bm-root .bm-own-actions button.bm-own-delete{color:#ffb2a9}#bm-root .bm-own-actions svg{width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}#bm-root .bm-own-actions button:active{background:#ffffff15}`;document.head.append(actionCss);const compactCss=N('style');compactCss.textContent=`#bm-root .bm-bubble{padding-right:32px!important;min-width:70px}#bm-root button.bm-message-options{position:absolute!important;top:2px!important;right:3px!important;left:auto!important;bottom:auto!important;width:26px;height:26px;min-height:0;min-width:0;display:grid;place-items:center;padding:0;border:0;border-radius:7px;background:transparent;color:#dfc58e;opacity:.9;touch-action:manipulation}#bm-root .bm-message-options svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}#bm-root .bm-message-options:active{background:#ffffff18}#bm-root .bm-action-menu{width:224px;max-width:calc(100vw - 20px);gap:3px;padding:5px;border-radius:11px}#bm-root .bm-action-reactions,#bm-root .bm-action-buttons{gap:2px;flex-wrap:nowrap;justify-content:space-between}#bm-root .bm-action-menu button{font-size:11px;min-height:27px;min-width:0;padding:3px 5px;border-radius:6px;line-height:1.2;white-space:nowrap;touch-action:manipulation}#bm-root .bm-action-reactions button{font-size:16px;min-height:28px;padding:2px;flex:1;border:none;background:transparent}#bm-root .bm-action-buttons{border-top:1px solid #514637;padding-top:4px}#bm-root .bm-action-buttons button{flex:1}#bm-root .bm-action-buttons .bm-mini-close{flex:0 0 25px;font-size:16px;background:transparent;border:0;color:#aaa}#bm-root .bm-action-buttons .bm-mini-delete{color:#ff9d98}`;document.head.append(compactCss);
 root=N('section');root.id='bm-root';head=N('div','bm-head');main=N('div','bm-main');notice=N('div','bm-notice');notice.setAttribute('role','status');quote=N('div','bm-reply');quote.hidden=true;form=N('form','bm-compose');form.hidden=true;input=N('input');input.placeholder='اكتب رسالة…';input.maxLength=10000;input.autocomplete='off';const send=B('إرسال',()=>{},'bm-send','إرسال');send.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 18-8-8 18-3-7-7-3Zm7 3 11-11"/></svg>';send.type='submit';const emoji=B('☺',()=>{const {overlay,box}=dialog('الرموز التعبيرية');const bar=N('div','bm-compose-emoji');for(const e of ['😀','❤️','😂','👍','🔥','😢','😍','🙏','👌','🎉'])bar.append(B(e,()=>{input.value+=e;overlay.remove();input.focus();}));box.append(bar,N('h3','','لمسات تقدير'));const gifts=N('div','el-gift-options');for(const gift of ['✦ أتمنى لك يوماً جميلاً','❋ وردة تقدير','✧ شكراً لوجودك','🦋 فراشة أمل','✷ نجمة لك','☾ ليلة هادئة'])gifts.append(B(gift,()=>{input.value=gift;overlay.remove();input.focus();}));box.append(gifts);},'bm-compose-emoticon','الرموز التعبيرية');const plus=B('＋',toggleMediaPanel,'bm-media-plus','المرفقات');const mic=B('♩',toggleRecording,'bm-mic','تسجيل صوتي');mic.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/></svg>';form.append(plus,input,emoji,mic,send);recordBar=N('div','bm-record-bar');recordBar.hidden=true;mediaPanel=N('div','bm-media-panel');mediaPanel.hidden=true;form.onsubmit=e=>{e.preventDefault();clearEditorialTyping();safe(sendMessage)();};input.addEventListener('input',()=>void editorialTypingInput());
 const bottom=N('nav','bm-bottom-nav');for(const [label,path,fn] of [
 ['اليوميات','<path d="m3 10 9-8 9 8v11h-6v-7H9v7H3z"/>',close],
 ['الزملاء','<circle cx="10" cy="7" r="3"/><path d="M3 21v-3a7 7 0 0 1 14 0v3M17 4a3 3 0 0 1 0 6M21 21v-3a6 6 0 0 0-3-5"/>',()=>{close();if(root.style.display==='none')toggleVisitorsSidebar();}],
 ['الرسائل','<path d="M21 11a9 9 0 0 1-9 9 10 10 0 0 1-4-.9L3 21l1.5-5A9 9 0 1 1 21 11Z"/>',showList],
 ['التنبيهات','<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',()=>{close();if(root.style.display==='none')handleNotificationClick();}],
 ['الإعدادات','<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/><circle cx="12" cy="12" r="7"/>',()=>window.openEditorialPreferences?.()]
 ]){const b=B('',fn,label==='الرسائل'?'active':'',label);b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg><span>'+label+'</span>';if(label==='الرسائل'||label==='التنبيهات'){const badge=N('span','bm-nav-count');badge.dataset.badgeSource=label==='الرسائل'?'msg-badge':'notify-badge';badge.hidden=true;b.append(badge);}bottom.append(b);}const copyBadges=()=>{for(const b of bottom.querySelectorAll('[data-badge-source]')){const source=$(b.dataset.badgeSource);const count=Number(source?.textContent)||0;b.textContent=String(count);b.hidden=!source||source.style.display==='none'||count===0;}};for(const id of ['msg-badge','notify-badge']){const source=$(id);if(source)new MutationObserver(copyBadges).observe(source,{attributes:true,childList:true,subtree:true,characterData:true});}copyBadges();root.append(bottom,head,notice,main,quote,mediaPanel,recordBar,form);document.body.append(root);let readScrollTimer;main.addEventListener('scroll',()=>{clearTimeout(readScrollTimer);readScrollTimer=setTimeout(safe(()=>markVisibleRead()),120);},{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&root.style.display==='flex'&&room)safe(()=>refreshThread())();});root.addEventListener('pointerdown',e=>{unlockAudio();if(!e.target.closest('.bm-bubble,.bm-action-menu,.bm-dialog'))clearMenus();});
}
const normalizedName=n=>String(n||'').trim().normalize('NFKC').toLowerCase()==='a'?'A':String(n||'').trim().normalize('NFKC');
async function profile(expected=username){const {data,error}=await db().auth.getSession();if(error)throw error;const u=data.session?.user;if(!u)return null;const p=await Q(T('profiles').select('*').eq('user_id',u.id).maybeSingle());return p&&p.display_name===normalizedName(expected)&&((p.display_name.toLowerCase()!=='a')||p.is_admin)?p:null;}
window.isVerifiedBeautyAdmin=async()=>{try{return !!(await profile('A'))?.is_admin;}catch{return false;}};
window.ensureBeautyStaffSession=async()=>{const name=normalizedName(username);if(!name)throw Error('سجل الدخول أولاً');const p=await ensureIdentity(name);if(!p||p.deleted_at||p.pending_claim)throw Error('تعذر التحقق من جلسة المستخدم');return p;};
const credentialKey=n=>'beauty-mail-device-v1:'+normalizedName(n).toLowerCase();
function hasDevice(n){try{return !!localStorage.getItem(credentialKey(n));}catch{return false;}}
async function loginAdminWithPin(pin){
 const res=await fetch(SUPABASE_URL+'/functions/v1/beauty-mail-admin-login',{method:'POST',headers:{'Content-Type':'application/json','apikey':SUPABASE_ANON_KEY,'Authorization':'Bearer '+SUPABASE_ANON_KEY},body:JSON.stringify({name:'A',pin})});
 const body=await res.json().catch(()=>({}));
 if(!res.ok||!body.token_hash)throw Error(body.error||'تعذر تسجيل دخول المدير');
 const result=await db().auth.verifyOtp({token_hash:body.token_hash,type:'email'});
 if(result.error)throw result.error;
 const p=await profile('A');
 if(!p?.is_admin)throw Error('تعذر التحقق من صلاحيات المدير');
 try{localStorage.removeItem(credentialKey('A'));}catch{}
 return p;
}
let staffEntryCode='';
const originalSearchGate=window.checkSecretCode;
if(typeof originalSearchGate==='function')window.checkSecretCode=function(){
 const val=$('header-search')?.value.trim()||'';
 if(val&&(val===String(appSettings.entranceCode)||val==='1993'))staffEntryCode=val;
 return originalSearchGate.apply(this,arguments);
};
let identityPromise=null,identityName='',lastIdentityFailure=0;
async function ensureIdentity(expected=username,activation=''){
 const name=normalizedName(expected);if(!name)return null;
 if(identityPromise&&identityName===name)return identityPromise;
 identityName=name;
 identityPromise=(async()=>{
  await requireStaffEntry(name);
  const p=await profile(name);if(p)return p;
  if(name==='A')throw Error('أدخل رمز المدير عند تسجيل الدخول باسم A');
  const key=credentialKey(name);let password=null;try{password=localStorage.getItem(key);}catch{}
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(name.toLowerCase()))),b=>b.toString(16).padStart(2,'0')).join('');
  const email='staff-'+hash.slice(0,40)+'@beauty-mail.example.com';
  const old=await db().auth.getSession();if(old.data.session)await db().auth.signOut({scope:'local'});
  let ok=false;
  if(password){const result=await db().auth.signInWithPassword({email,password});ok=!result.error;}
  if(!ok){
   if(!staffEntryCode)throw Error('ارجع إلى المجلة وأدخل رمز الدخول المعتاد مرة أخرى.');
   const res=await fetch(SUPABASE_URL+'/functions/v1/beauty-mail-enroll',{method:'POST',headers:{'Content-Type':'application/json','apikey':SUPABASE_ANON_KEY,'Authorization':'Bearer '+SUPABASE_ANON_KEY},body:JSON.stringify({action:'session',name,entrance:staffEntryCode})});
   const body=await res.json().catch(()=>({}));
   if(!res.ok||!body.token_hash)throw Error(body.error||'تعذر فتح البريد، حاول مجدداً');
   const result=await db().auth.verifyOtp({token_hash:body.token_hash,type:'email'});
   if(result.error)throw result.error;
  }
  const next=await profile(name);if(!next)throw Error('تعذر ربط اسم المستخدم بالمتصفح');return next;
 })();
 try{return await identityPromise;}finally{identityPromise=null;identityName='';}
}

function header(){
 root.classList.toggle('bm-thread',!!room);
 const back=B('‹',room?showList:close,'bm-back','رجوع'),title=N('div','bm-header-title');
 title.append(N('h3','',room?roomTitle(room):'بريد زملاء العمل'));
 head.replaceChildren(back,title);
 if(room){
  const name=roomTitle(room),person=mailVisitors.find(v=>normalizedName(v.username)===name);
  const online=room.kind==='direct'&&mailOnlineNames().has(name);
  title.append(N('small',online?'bm-contact-online':'',room.kind==='group'?room.members.length+' أعضاء':online?'● متصل الآن':mailAgo(person?.entry_time)||'غير متصل'));
  const avatar=N('span','bm-contact-avatar',name.slice(0,1));if(person?.photo_url){try{const url=new URL(person.photo_url);if(url.protocol==='https:'){const image=N('img');image.src=url.href;image.alt='';image.onerror=()=>image.remove();avatar.append(image);}}catch{}}if(online)avatar.append(N('i','bm-contact-dot'));
  head.insertBefore(avatar,title);
  const phone=B('',()=>startCall('audio'),'bm-header-icon','اتصال صوتي');phone.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A18 18 0 0 1 2.1 4.2 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.7l.7 3a2 2 0 0 1-.5 2l-1.3 1.3a14 14 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2-.5l3 .7a2 2 0 0 1 1.8 2z"/></svg>';head.append(phone);
  if(video)head.append(B('🎥',()=>startCall('video'),'bm-header-icon','اتصال فيديو'));const timer=B(timerHeaderLabel(),()=>choosePersonalTimer(room),'bm-header-icon bm-personal-timer','مؤقت رسائلي');head.append(timer,B('⋯',()=>roomMenu(room),'bm-header-icon','خيارات المحادثة'));
 }
}
function close(){clearEditorialTyping();if(invite){error('اقبل المكالمة أو ارفضها أولاً');return;}if(call){callBox?.classList.add('ed-call-mini');clearMenus();cancelRecording();++epoch;clearInterval(poll);poll=null;room=null;reply=null;root.style.display='none';openStaffMoments();return;}if(busy){error('انتظر اكتمال الإرسال');return;}clearMenus();cancelRecording();if(mediaPanel)mediaPanel.hidden=true;++epoch;clearInterval(poll);poll=null;room=null;reply=null;me=null;root.style.display='none';openStaffMoments();}
async function signOut(){clearStaffRememberedName();exitChat();}
function showIdentityStatus(message){
 room=null;header();form.hidden=true;quote.hidden=true;main.replaceChildren();
 const box=N('div','bm-login');box.append(N('h3','','بريد زملاء العمل'),N('p','',message),B('إعادة المحاولة',open),B('رجوع إلى اليوميات',close));if(normalizedName(username)==='A')box.append(B('العودة إلى تسجيل الاسم',signOut));main.append(box);
}
async function open(){if(!username||document.documentElement.classList.contains('ed-screen-locked'))return;make();$('staff-moments-interface').style.display='none';root.style.display='flex';notice.textContent='';room=null;header();form.hidden=true;main.replaceChildren(N('p','','جاري فتح المحادثات…'));try{const e=++epoch;const p=me&&me.display_name===normalizedName(username)?me:await ensureIdentity();if(e!==epoch||root.style.display!=='flex')return;me=p;if(cacheUid!==me.user_id){people=[];rooms=[];mailVisitors=[];mailSummaries.clear();mediaUrls.clear();}await showList();startPoll();}catch(e){showIdentityStatus(e.message||'تعذر فتح البريد');}}
function startPoll(){clearInterval(poll);poll=setInterval(safe(async()=>{if(!root?.isConnected){clearInterval(poll);await leaveCall();return;}if(!me||root.style.display!=='flex')return;try{await syncCalls();}catch(e){console.warn('Call sync',e?.message);}if(!document.hidden&&!busy){if(room){await refreshThread();await editorialTypingRefresh();}else await refreshList();}}),2500);}
async function directory(){const uid=me?.user_id;const [ps,visitors,c]=await Promise.all([Q(T('profiles').select('*').order('display_name')),db().from('visitor_logs').select('username,photo_url,entry_time').order('username'),Q(T('config').select('video_enabled').eq('id',1).maybeSingle())]);if(!uid||me?.user_id!==uid)return;if(cacheUid!==uid){rooms=[];rows=[];mailSummaries.clear();mediaUrls.clear();mailVisitors=[];mailFilter='all';mailSearch='';}if(visitors.error)throw visitors.error;mailVisitors=visitors.data||[];const registered=new Set(mailVisitors.map(v=>normalizedName(v.username).toLowerCase()));people=(ps||[]).filter(p=>!p.deleted_at&&(registered.has(normalizedName(p.display_name).toLowerCase())||['A','N'].includes(String(p.display_name).trim().toUpperCase())));const old=video;video=!!c?.video_enabled;cacheUid=uid;if(old!==video&&room)header();}
async function showList(){if(busy)return;clearEditorialTyping();clearMenus();cancelRecording();mediaPanel.hidden=true;++epoch;room=null;reply=null;form.hidden=true;quote.hidden=true;renderSig='';header();ensureListUI();if(cacheUid===me?.user_id)drawMailDirectory();await refreshList();}
function mailOnlineNames(){try{return new Set(Object.values(presenceChannel?.presenceState()||{}).flat().map(v=>normalizedName(v.user)));}catch{return new Set();}}
function mailAgo(t){if(!t||!Number.isFinite(+new Date(t)))return '';const m=Math.max(0,Math.floor((Date.now()-new Date(t))/60000));return m<1?'منذ لحظات':m<60?'آخر دخول منذ '+m+' د':m<1440?'آخر دخول منذ '+Math.floor(m/60)+' س':'آخر دخول منذ '+Math.floor(m/1440)+' يوم';}
function drawMailDirectory(){
 const list=$('bm-directory-list');if(!list||!me)return;
 list.replaceChildren();const online=mailOnlineNames(),q=mailSearch.trim().toLowerCase(),contacts=new Map();
 for(const v of mailVisitors){const name=normalizedName(v.username);if(name&&name!==normalizedName(me.display_name))contacts.set(name.toLowerCase(),{name,visitor:v});}
 for(const p of people){if(p.user_id===me.user_id)continue;const name=normalizedName(p.display_name),key=name.toLowerCase();contacts.set(key,{...contacts.get(key),name,profile:p});}
 const groups=rooms.filter(r=>r.kind==='group'&&roomTitle(r).toLowerCase().includes(q)&&(mailFilter==='all'||mailFilter==='unread'&&(mailSummaries.get(r.id)?.unread||0)>0));
 for(const r of groups){const line=N('div','bm-contact-line');const btn=B('',()=>openRoom(r),'bm-contact-button');const av=N('span','bm-contact-avatar','◉');const info=N('span','bm-contact-info');info.append(N('b','',roomTitle(r)),N('small','',r.members.length+' أعضاء'));btn.append(av,info);line.append(btn,B('⋯',()=>roomMenu(r),'bm-contact-menu','خيارات المجموعة'));list.append(line);}
 const roomFor=c=>c.profile&&rooms.find(r=>r.kind==='direct'&&r.members.includes(c.profile.user_id));
 const summaryFor=c=>mailSummaries.get(roomFor(c)?.id);
 const sorted=[...contacts.values()].filter(c=>c.name.toLowerCase().includes(q)&&(mailFilter==='all'||mailFilter==='online'&&online.has(c.name)||mailFilter==='unread'&&(summaryFor(c)?.unread||0)>0)).sort((a,b)=>String(summaryFor(b)?.last?.created_at||'').localeCompare(String(summaryFor(a)?.last?.created_at||''))||Number(online.has(b.name))-Number(online.has(a.name))||a.name.localeCompare(b.name,'ar'));
 for(const c of sorted){
  const line=N('div','bm-contact-line'),btn=B('',async()=>{if(busy)return;busy=true;let id;try{notice.textContent='جاري فتح المحادثة…';id=c.profile?.user_id||await prepareMailContact(c.name);}finally{busy=false;notice.textContent='';}await direct(id);},'bm-contact-button');
  const av=N('span','bm-contact-avatar',c.name.slice(0,1).toUpperCase()),photo=typeof editorialAvatarUrl==='function'?editorialAvatarUrl(c.visitor?.photo_url,c.name):c.visitor?.photo_url;
  if(photo){try{const url=new URL(photo);if(url.protocol==='https:'||photo.startsWith('data:image/svg+xml;charset=utf-8,')){const img=N('img');img.src=photo;img.alt='';img.onerror=()=>img.remove();av.append(img);}}catch{}}
  if(online.has(c.name))av.append(N('i','bm-contact-dot'));
  const info=N('span','bm-contact-info');info.append(N('b','',c.name),N('small',online.has(c.name)?'bm-contact-online':'',online.has(c.name)?'متصل الآن':mailAgo(c.visitor?.entry_time)||'غير متصل'));
  const existing=roomFor(c),summary=summaryFor(c);
  if(summary?.last){const preview=N('small','bm-last-message',messagePreview(summary.last));info.append(preview);}
  btn.append(av,info);line.append(btn);
  if(summary?.last){const side=N('div','bm-contact-side');side.append(N('small','',time(summary.last.created_at)));if(summary.unread){side.append(N('span','bm-unread-count',String(summary.unread)));line.classList.add('bm-unread-row');}line.append(side);}
  if(existing)line.append(B('⋯',()=>roomMenu(existing),'bm-contact-menu','خيارات المحادثة'));
  else line.append(N('span','bm-contact-arrow','‹'));
  list.append(line);
 }
 if(!sorted.length&&!groups.length)list.append(N('p','bm-empty',q?'لا توجد نتائج':'لا يوجد زملاء مسجلون'));
}
async function refreshList(){if(busy||!me||listLoading)return;listLoading=true;const e=epoch,uid=me.user_id;try{const [_,rsResult]=await Promise.all([directory(),Q(T('rooms').select('*').order('created_at',{ascending:false}))]);const rs=rsResult||[];if(e!==epoch||room||me?.user_id!==uid)return;rooms=rs;ensureListUI();drawMailDirectory();const summaries=new Map();
 if(rs.length){const ms=await Q(T('messages').select('id,room_id,sender_id,body,media_type,created_at,personal_timer_seconds,expires_at,beauty_mail_receipts(user_id,read_at)').in('room_id',rs.map(r=>r.id)).order('created_at',{ascending:false}).limit(500))||[];for(const m of ms){let s=summaries.get(m.room_id);if(!s){s={last:m,unread:0};summaries.set(m.room_id,s);}if(m.sender_id!==uid&&!m.beauty_mail_receipts?.some(x=>x.user_id===uid&&x.read_at))s.unread++;}}
 if(e!==epoch||room||me?.user_id!==uid)return;rooms=rs;mailSummaries=summaries;const sig=JSON.stringify([rs,people,mailVisitors,[...mailOnlineNames()].sort(),[...summaries]]);if(sig===renderSig&&$('bm-directory-list'))return;renderSig=sig;ensureListUI();drawMailDirectory();}finally{listLoading=false;}}
function ensureListUI(){if(!$('bm-directory-list')){main.replaceChildren();const toolbar=N('div','bm-directory-tools');const search=N('input');search.type='search';search.placeholder='ابحث عن زميل…';search.value=mailSearch;search.oninput=()=>{mailSearch=search.value;drawMailDirectory();};toolbar.append(search,B('＋',()=>members(null),'bm-new-group','إنشاء مجموعة'));main.append(toolbar);const filters=N('div','bm-mail-filters');for(const [id,title] of [['all','الكل'],['unread','غير المقروءة'],['online','المتصلون']]){const f=B(title,()=>{mailFilter=id;for(const el of filters.children)el.classList.toggle('active',el===f);drawMailDirectory();},mailFilter===id?'active':'');filters.append(f);}main.append(filters);const list=N('div');list.id='bm-directory-list';main.append(list);}}

async function prepareMailContact(name){
 const {data,error}=await db().auth.getSession();if(error)throw error;
 const token=data.session?.access_token;if(!token)throw Error('تعذر التحقق من الجلسة');
 const res=await fetch(SUPABASE_URL+'/functions/v1/beauty-mail-enroll',{method:'POST',headers:{'Content-Type':'application/json','apikey':SUPABASE_ANON_KEY,'Authorization':'Bearer '+token},body:JSON.stringify({action:'prepare',name})});
 const body=await res.json().catch(()=>({}));
 if(!res.ok||!body.profile?.user_id)throw Error(body.error||'تعذر فتح محادثة الزميل');
 const p=body.profile;if(!people.some(x=>x.user_id===p.user_id))people.push(p);
 return p.user_id;
}
async function direct(id){const ids=[id,me.user_id].sort(),key=ids.join(':');let r=rooms.find(x=>x.direct_key===key)||await Q(T('rooms').select('*').eq('direct_key',key).maybeSingle());if(!r){const {data,error}=await T('rooms').insert({kind:'direct',owner_id:me.user_id,members:ids,direct_key:key}).select().single();if(error){r=await Q(T('rooms').select('*').eq('direct_key',key).maybeSingle());if(!r)throw error;}else r=data;}await openRoom(r);}
function dialog(title){root.querySelector('.bm-dialog')?.remove();const overlay=N('div','bm-dialog');overlay.style.cssText='position:absolute;inset:0;background:#000a;z-index:10;display:grid;place-items:center;padding:14px';const box=N('div','bm-login');box.style.cssText='width:min(100%,420px);max-height:80dvh;overflow:auto;background:#212224;border:1px solid #61543c;border-radius:14px';box.append(N('h3','',title),B('إغلاق',()=>overlay.remove()));overlay.append(box);root.append(overlay);return{overlay,box};}
async function members(r){await directory();const {overlay,box}=dialog(r?'أعضاء المجموعة':'إنشاء مجموعة');const field=N('input');field.placeholder='اسم المجموعة';field.maxLength=100;field.value=r?.title||'';box.append(field);const selected=new Set(r?.members||[me.user_id]);for(const p of people.filter(p=>p.user_id!==me.user_id)){const l=N('label','bm-row'),c=N('input');c.type='checkbox';c.checked=selected.has(p.user_id);c.onchange=()=>c.checked?selected.add(p.user_id):selected.delete(p.user_id);l.append(c,N('span','',p.display_name));box.append(l);}box.append(B('حفظ',async()=>{if(selected.size<2)throw Error('اختر زميلاً واحداً على الأقل');const obj={title:field.value.trim()||'مجموعة',members:[...selected]};const x=r?await Q(T('rooms').update(obj).eq('id',r.id).select().single()):await Q(T('rooms').insert({...obj,kind:'group',owner_id:me.user_id}).select().single());overlay.remove();await openRoom(x);}));}
function personalTimerKey(r){return 'editorial-timer:'+me?.user_id+':'+r.id;}
function timerPreference(r=room){if(!r||!me)return {mode:'shared',seconds:0};try{const v=localStorage.getItem(personalTimerKey(r));if(v===null)return {mode:'shared',seconds:0};const p=JSON.parse(v);if(p&&typeof p==='object'&&['shared','personal'].includes(p.mode)&&Number.isInteger(p.seconds)&&p.seconds>=0&&p.seconds<=86400)return p;if(Number.isInteger(p)&&p>=0&&p<=86400)return {mode:'personal',seconds:p};}catch{}return {mode:'shared',seconds:0};}
function personalTimer(r=room){const p=timerPreference(r);return p.mode==='shared'?Number(r?.timer_seconds)||0:p.seconds;}
function timerLabel(n){return n===0?'متوقف':n===60?'دقيقة':n===300?'5 دقائق':n===3600?'ساعة':n===86400?'24 ساعة':n+' ث';}
function timerHeaderLabel(r=room){return personalTimer(r)?'⏱ '+timerLabel(personalTimer(r)):'⏱';}
function choosePersonalTimer(r){
 const {overlay,box}=dialog('مؤقت الرسائل'),p=timerPreference(r),uid=me?.user_id;
 const canShare=r.kind==='direct'||r.owner_id===uid;
 let mode=p.mode==='shared'?'shared':p.seconds?'personal':'off';
 let shared=Number(r.timer_seconds)||0,personal=p.seconds||30;
 box.classList.add('ed-timer-sheet');
 const existing=box.querySelector('button');if(existing){existing.textContent='×';existing.classList.add('ed-timer-close');existing.setAttribute('aria-label','إغلاق');}
 const modes=N('div','ed-timer-modes'),durations=N('div','ed-timer-durations'),hint=N('p','ed-timer-hint'),title=N('small','ed-timer-duration-title','المدة');
 const custom=N('input','ed-timer-custom');custom.type='number';custom.min='1';custom.max='86400';custom.placeholder='مدة أخرى بالثواني';custom.hidden=true;
 const options=[5,10,30,60,300,3600,86400];
 function render(){
  modes.replaceChildren();for(const [k,label] of [['shared','مشترك'],['personal','شخصي'],['off','إيقاف']]){const el=B(label,()=>{mode=k;custom.hidden=true;render();},mode===k?'selected':'');el.setAttribute('aria-pressed',String(mode===k));modes.append(el);}
  durations.replaceChildren();const editable=mode==='personal'||(mode==='shared'&&canShare);
  title.hidden=mode==='off';durations.hidden=mode==='off';
  if(mode==='off'){hint.textContent='رسائلك الجديدة بدون مؤقت.';custom.hidden=true;return;}
  const value=mode==='shared'?shared:personal;
  if(!editable){durations.append(N('span','ed-timer-static',timerLabel(value)));custom.hidden=true;}
  else{const values=[...new Set([...(mode==='shared'?[0]:[]),...options,...(value>0?[value]:[])])].sort((a,b)=>a-b);for(const n of values){const el=B(timerLabel(n),()=>{if(mode==='shared')shared=n;else personal=n;custom.hidden=true;render();},n===value?'selected':'');el.setAttribute('aria-pressed',String(n===value));durations.append(el);}durations.append(B('أخرى',()=>{custom.hidden=false;custom.value=String(value||30);custom.focus();}));}
  hint.textContent=mode==='shared'?'مدة واحدة لمن يستخدم المشترك. يبدأ العد عند مشاهدة كل مستلم.':'المدة لرسائلك فقط. يبدأ العد عند مشاهدة كل مستلم.';
 }
 box.append(modes,title,durations,custom,hint);
 const save=B('تم',async()=>{if(!me||me.user_id!==uid||!overlay.isConnected)return;if(!custom.hidden){const v=Number(custom.value);if(!Number.isInteger(v)||v<1||v>86400){hint.textContent='اختر مدة بين ثانية و24 ساعة.';return;}if(mode==='shared')shared=v;else personal=v;}
 save.disabled=true;try{
  if(mode==='shared'&&canShare&&shared!==Number(r.timer_seconds||0)){const updated=await Q(T('rooms').update({timer_seconds:shared}).eq('id',r.id).select().single());if(room?.id===r.id)room=updated;}
  localStorage.setItem(personalTimerKey(r),JSON.stringify({mode:mode==='shared'?'shared':'personal',seconds:mode==='personal'?personal:0}));
  overlay.remove();if(room?.id===r.id){header();notice.textContent='';}else if(!room)await refreshList();
 }catch(e){hint.textContent=e?.message||'تعذر حفظ المؤقت';}finally{save.disabled=false;}
 },'ed-timer-save');box.append(save);render();
}
async function roomMenu(r){const {overlay,box}=dialog(roomTitle(r));box.append(ringMuteButton());box.append(B('⏱ المؤقت المشترك والشخصي',()=>{overlay.remove();choosePersonalTimer(r);}));if(r.kind==='group'&&r.owner_id===me.user_id)box.append(B('إضافة أو إزالة أعضاء',()=>{overlay.remove();return members(r);}));if(r.kind==='direct')box.append(B('＋ إنشاء مجموعة منفصلة',()=>{overlay.remove();return members(null);}));if(r.kind==='direct'||r.owner_id===me.user_id)box.append(B('🗑 حذف المحادثة لدى الجميع',async()=>{if(!confirm('حذف هذه المحادثة وجميع رسائلها لدى كل الأطراف؟'))return;const deleted=await Q(T('rooms').delete().eq('id',r.id).select('id'));if(!deleted?.length)throw Error('لم يتم الحذف');overlay.remove();await showList();},'danger'));}
async function openRoom(r){if(busy)return;clearEditorialTyping();clearMenus();cancelRecording();mediaPanel.hidden=true;++epoch;room=r;rows=[];reply=null;quote.hidden=true;form.hidden=false;renderSig='';main.replaceChildren();header();await refreshThread();input.focus();}
function clearMenus(){root?.querySelectorAll('.bm-action-menu,.bm-emoji').forEach(x=>x.remove());}
function setReply(m){reply=m;quote.replaceChildren(N('span','',label(m.sender_id)+': '+messagePreview(m).slice(0,100)),B('×',()=>{reply=null;quote.hidden=true;},'','إلغاء الرد'));quote.hidden=false;input.focus();}
async function react(m,emoji){const own=m.beauty_mail_reactions?.find(x=>x.user_id===me.user_id);if(own?.emoji===emoji)await Q(T('reactions').delete().eq('message_id',m.id).eq('user_id',me.user_id));else await Q(T('reactions').upsert({message_id:m.id,user_id:me.user_id,emoji}));await refreshThread();}
function ownMessageContext(m){
 if(!room||!me||String(m.sender_id)!==String(me.user_id))return null;
 const roomId=room.id,uid=me.user_id;
 return {roomId,uid,same:()=>room?.id===roomId&&me?.user_id===uid};
}
function editOwnMessage(m){
 const ctx=ownMessageContext(m);if(!ctx||m.media_type&&m.media_type!=='text')return;
 clearMenus();const {overlay,box}=dialog('تعديل الرسالة');const field=N('textarea','bm-edit-text');field.value=m.body;field.maxLength=10000;box.append(field);
 const save=B('حفظ التعديل',async()=>{
  if(!ctx.same())return;
  const v=field.value.trim();if(!v){error('اكتب نص الرسالة');return;}if(v===m.body){overlay.remove();return;}
  save.disabled=true;try{const updated=await Q(T('messages').update({body:v}).eq('id',m.id).eq('sender_id',ctx.uid).eq('room_id',ctx.roomId).select('id'));if(!updated?.length)throw Error('تعذر تعديل الرسالة');overlay.remove();renderSig='';await refreshThread();}finally{save.disabled=false;}
 });box.append(save);field.focus();
}
async function deleteOwnMessage(m){
 const ctx=ownMessageContext(m),isAdmin=me?.display_name==='A'&&me?.is_admin===true;
 if(!room||!me||(!ctx&&!isAdmin))return;
 const roomId=room.id,uid=me.user_id,same=()=>room?.id===roomId&&me?.user_id===uid;
 clearMenus();if(!confirm(ctx?'حذف رسالتك لدى الجميع؟':'حذف هذه الرسالة لدى الجميع بصفتك المدير؟')||!same())return;
 let query=T('messages').delete().eq('id',m.id).eq('room_id',roomId);
 if(ctx)query=query.eq('sender_id',uid);
 const removed=await Q(query.select('id'));if(!removed?.length)throw Error('تعذر حذف الرسالة');
 $('bm-message-'+m.id)?.remove();renderSig='';
 if(['image','video','audio'].includes(m.media_type)){mediaUrls.delete(m.body);if(ctx){const result=await db().storage.from('beauty-mail-media').remove([m.body]);if(result.error)console.warn('Media cleanup',result.error.message);}}
 if(same())await refreshThread();
}
function ownMessageActions(m){
 const actions=N('div','bm-own-actions');
 if(!m.media_type||m.media_type==='text'){
  const edit=B('تعديل',()=>editOwnMessage(m),'bm-own-edit','تعديل رسالتي');
  edit.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l4-1 12-12-4-4L4 15z"/></svg><span>تعديل</span>';actions.append(edit);
 }
 const del=B('حذف',()=>deleteOwnMessage(m),'bm-own-delete danger','حذف رسالتي لدى الجميع');
 del.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6m4-6v6"/></svg><span>حذف</span>';actions.append(del);
 return actions;
}
function menu(b,m){
 clearMenus();if(!room||!me)return;
 const roomId=room.id,uid=me.user_id,bar=N('div','bm-action-menu');
 bar.dataset.messageId=String(m.id);
 const same=()=>room?.id===roomId&&me?.user_id===uid;
 const reactions=N('div','bm-action-reactions');
 for(const em of ['❤️','😂','👍','🔥','😮','😢'])reactions.append(B(em,async()=>{bar.remove();if(same())await react(m,em);}));
 bar.append(reactions);
 const actions=N('div','bm-action-buttons');
 actions.append(B('رد',()=>{bar.remove();if(same())setReply(m);},'bm-mini-reply','رد على الرسالة'));
 if(String(m.sender_id)===String(uid)){
  if(!m.media_type||m.media_type==='text')actions.append(B('تعديل',()=>editOwnMessage(m),'bm-mini-edit','تعديل الرسالة'));
 }
 if(String(m.sender_id)===String(uid)||(me.display_name==='A'&&me.is_admin===true))actions.append(B('حذف',()=>deleteOwnMessage(m),'danger bm-mini-delete','حذف الرسالة لدى الجميع'));
 actions.append(B('×',()=>bar.remove(),'bm-mini-close','إغلاق القائمة'));bar.append(actions);
 root.append(bar);
 const place=()=>{
  if(!bar.isConnected)return;
  const vv=window.visualViewport,bounds=root.getBoundingClientRect(),rect=b.getBoundingClientRect(),visible=main.getBoundingClientRect(),pad=10;
  const vLeft=vv?.offsetLeft||0,vTop=vv?.offsetTop||0,vWidth=vv?.width||window.innerWidth,vHeight=vv?.height||window.innerHeight;
  const leftEdge=Math.max(bounds.left,vLeft),rightEdge=Math.min(bounds.right,vLeft+vWidth);
  const upper=Math.max(bounds.top,vTop,visible.top)+pad,lower=Math.min(bounds.bottom,vTop+vHeight,visible.bottom)-pad;
  bar.style.setProperty('width',Math.max(1,Math.min(224,rightEdge-leftEdge-2*pad))+'px','important');
  bar.style.setProperty('max-height',Math.max(1,lower-upper)+'px','important');
  const above=rect.top-bar.offsetHeight-8,below=rect.bottom+8;
  const top=above>=upper?above:below+bar.offsetHeight<=lower?below:Math.max(upper,lower-bar.offsetHeight);
  bar.style.setProperty('top',top+'px','important');
  bar.style.setProperty('left','auto','important');
  bar.style.setProperty('right',Math.max(pad,window.innerWidth-rightEdge+pad)+'px','important');
  bar.style.setProperty('bottom','auto','important');
 };
 place();requestAnimationFrame(place);
}
function gestures(b,m){let g=null,t=null;const stop=()=>{clearTimeout(t);t=null;};b.tabIndex=0;b.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button,.bm-quote,audio,video'))return;g={id:e.pointerId,x:e.clientX,y:e.clientY,held:false,bad:false};stop();t=setTimeout(()=>{if(g&&!g.bad){g.held=true;menu(b,m);}},480);});b.addEventListener('pointermove',e=>{if(!g||g.id!==e.pointerId||g.held||g.bad)return;const x=e.clientX-g.x,y=e.clientY-g.y;if(Math.abs(x)>10||Math.abs(y)>10)stop();if(Math.abs(y)>15&&Math.abs(y)>Math.abs(x)){g.bad=true;b.style.transform='';return;}if(Math.abs(x)>15&&Math.abs(x)>Math.abs(y)*1.4)b.style.transform='translateX('+Math.max(-75,Math.min(75,x))+'px)';});const finish=(e,cancel)=>{stop();if(!g||g.id!==e.pointerId)return;const x=e.clientX-g.x,y=e.clientY-g.y;if(!cancel&&!g.bad&&!g.held&&Math.abs(x)>=55&&Math.abs(x)>Math.abs(y)*1.4){clearMenus();setReply(m);}b.style.transform='';g=null;};b.addEventListener('pointerup',e=>finish(e,false));b.addEventListener('pointercancel',e=>finish(e,true));b.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')finish(e,true);});b.addEventListener('contextmenu',e=>{e.preventDefault();if(!e.target.closest('button,audio,video'))menu(b,m);});b.addEventListener('keydown',e=>{if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){e.preventDefault();menu(b,m);}if(e.altKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))setReply(m);});}
// Stable, decorative identity for ordinary text messages; never inferred from content.
function editorialMessageAtmosphere(id,sender){
 let hash=2166136261;for(const c of String(id)+'|'+String(sender)){hash^=c.codePointAt(0);hash=Math.imul(hash,16777619);}
 return (hash>>>0)%8;
}
let elTypingLast=0,elTypingRoom='',elTypingBusy=false;
function clearEditorialTyping(){const id=elTypingRoom,uid=me?.user_id;elTypingRoom='';elTypingLast=0;root?.querySelector('.el-typing-pulse')?.remove();if(id&&uid)db().from('beauty_mail_typing').delete().eq('room_id',id).eq('user_id',uid).then(()=>{},()=>{});}
async function editorialTypingInput(){
 if(!room||!me||document.hidden||document.documentElement.classList.contains('ed-screen-locked'))return;
 if(!input.value.trim()){clearEditorialTyping();return;}
 const id=room.id,uid=me.user_id;if(elTypingRoom===id&&Date.now()-elTypingLast<2500||elTypingBusy)return;
 elTypingLast=Date.now();elTypingRoom=id;elTypingBusy=true;
 try{await db().from('beauty_mail_typing').upsert({room_id:id,user_id:uid},{onConflict:'room_id,user_id'});}catch{}finally{elTypingBusy=false;}
}
async function editorialTypingRefresh(){
 if(!room||!me||document.hidden||root?.style.display!=='flex')return;
 const id=room.id,uid=me.user_id;
 try{const {data,error}=await db().from('beauty_mail_typing').select('user_id').eq('room_id',id).neq('user_id',uid);
 if(error||room?.id!==id||me?.user_id!==uid||root.style.display!=='flex')return;
 let line=root.querySelector('.el-typing-pulse');if(!data?.length){line?.remove();return;}
 if(!line){line=N('div','el-typing-pulse');line.setAttribute('role','status');const light=N('span','el-typing-orb');light.setAttribute('aria-hidden','true');line.append(light,N('span','el-typing-label'));form.before(line);}
 const names=data.map(x=>label(x.user_id)).filter(Boolean);const value=names.length===1?names[0]+' يكتب الآن…':'زملاؤك يكتبون الآن…';const target=line.querySelector('.el-typing-label');if(target.textContent!==value)target.textContent=value;
 }catch{}
}
function decorateEditorialMessage(b,m){
 if(m.media_type&&m.media_type!=='text')return;
 b.classList.add('el-atmospheric-message');
 b.dataset.elAtmosphere=String(editorialMessageAtmosphere(m.id,m.sender_id));
 const accent=N('span','el-message-glimmer');accent.setAttribute('aria-hidden','true');b.prepend(accent);
 const gifts={'✦ أتمنى لك يوماً جميلاً':'✦','❋ وردة تقدير':'❋','✧ شكراً لوجودك':'✧','🦋 فراشة أمل':'🦋','✷ نجمة لك':'✷','☾ ليلة هادئة':'☾'};if(Object.hasOwn(gifts,m.body)){const gift=N('span','el-gift-spark',gifts[m.body]);gift.setAttribute('aria-hidden','true');b.append(gift);}
}
async function refreshThread(){if(!room||busy)return;const e=epoch,id=room.id;const r=await Q(T('rooms').select('*').eq('id',id).maybeSingle());if(e!==epoch)return;if(!r){await showList();return;}const timerChanged=room.timer_seconds!==r.timer_seconds;room=r;if(timerChanged)header();const rr=await Q(T('messages').select('*,beauty_mail_receipts(user_id,read_at,delivered_at),beauty_mail_reactions(user_id,emoji)').eq('room_id',id).order('created_at',{ascending:false}).limit(150))||[];if(e!==epoch)return;rows=rr.reverse();const visible=rows.filter(m=>!m.expires_at||new Date(m.expires_at)>new Date());const sig=JSON.stringify(visible);if(sig!==renderSig){if(root.querySelector('.bm-action-menu')){await markVisibleRead(e,id);return;}const near=main.scrollHeight-main.scrollTop-main.clientHeight<100;const playing=main.querySelectorAll('audio,video');if([...playing].some(x=>!x.paused&&!x.ended)){await markVisibleRead(e,id);return;}renderSig=sig;main.replaceChildren();let previousDay='';for(const m of visible){const day=new Date(m.created_at).toDateString();if(day!==previousDay){previousDay=day;main.append(N('div','bm-date-separator',new Date(m.created_at).toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'})));}const own=String(m.sender_id)===String(me.user_id),b=N('div','bm-bubble'+(own?' bm-mine':''));b.id='bm-message-'+m.id;decorateEditorialMessage(b,m);const options=B('',()=>{if(root.querySelector('.bm-action-menu')?.dataset.messageId===String(m.id)){clearMenus();return;}menu(b,m);},'bm-message-options','خيارات الرسالة');options.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>';b.append(options);if(room.kind==='group'&&!own){const name=label(m.sender_id),sender=N('b','el-message-sender'),av=N('img','bm-sender-avatar');const person=mailVisitors.find(v=>normalizedName(v.username)===normalizedName(name));av.alt='';if(typeof editorialAvatarUrl==='function'){av.src=editorialAvatarUrl(person?.photo_url,name);av.onerror=()=>{av.onerror=null;av.src=editorialAvatarFallback(name);};}else{try{const u=new URL(person?.photo_url||'');if(u.protocol==='https:')av.src=u.href;}catch{}}if(av.hasAttribute('src'))sender.append(av);sender.append(document.createTextNode(name));b.append(sender);}if(m.reply_id){const original=visible.find(x=>x.id===m.reply_id);const q=N('div','bm-quote',original?label(original.sender_id)+': '+messagePreview(original).slice(0,100):'رسالة سابقة');q.onclick=()=>$('bm-message-'+m.reply_id)?.scrollIntoView({behavior:'smooth',block:'center'});b.append(q);}appendMessageMedia(b,m);if(m.media_type==='text'&&['✦ أتمنى لك يوماً جميلاً','❋ وردة تقدير','✧ شكراً لوجودك','🦋 فراشة أمل','✷ نجمة لك','☾ ليلة هادئة'].includes(m.body)){b.classList.add('el-gift-message');}const meta=N('div','bm-meta',time(m.created_at)+(m.edited_at?' · تم التعديل':''));if(own){const rec=m.beauty_mail_receipts||[],others=room.members.filter(x=>x!==me.user_id);const allRead=others.every(x=>rec.some(z=>z.user_id===x&&z.read_at));const allDelivered=others.every(x=>rec.some(z=>z.user_id===x));const state=allRead?'read':allDelivered?'delivered':'sent';const ticks=N('span','bm-read-ticks bm-ticks-'+state);ticks.innerHTML=state==='sent'?'<svg viewBox="0 0 22 16" aria-hidden="true"><path d="m5 8 4 4 9-9"/></svg>':'<svg viewBox="0 0 22 16" aria-hidden="true"><path d="m2 8 4 4 9-9M10 12l9-9"/></svg>';ticks.title=allRead?'تمت القراءة':allDelivered?'دخل المستلم إلى الموقع ولم يقرأ الرسالة':'تم الإرسال ولم يدخل المستلم بعد';ticks.setAttribute('aria-label',ticks.title);meta.append(ticks);}if(m.expires_at||m.personal_timer_seconds>0){const timer=N('span','bm-message-timer',' · ⏱');timer.dataset.seconds=String(m.personal_timer_seconds||0);const first=own?m.created_at:m.beauty_mail_receipts?.find(x=>x.user_id===me.user_id)?.read_at;timer.dataset.deadline=first&&m.personal_timer_seconds>0?String(Date.parse(first)+m.personal_timer_seconds*1000):m.expires_at?String(Date.parse(m.expires_at)):'';meta.append(timer);}b.append(meta);const reacts=m.beauty_mail_reactions||[];if(reacts.length)b.append(N('div','',reacts.map(x=>x.emoji).join(' ')));gestures(b,m);main.append(b);}if(near)main.scrollTop=main.scrollHeight;}
 await markVisibleRead(e,id);}
let markingRead=false;
async function markVisibleRead(e=epoch,id=room?.id){
 if(markingRead||!me||!id||e!==epoch||room?.id!==id||document.hidden||root?.style.display!=='flex'||(callBox?.isConnected&&!callBox.classList.contains('ed-call-mini'))||root.querySelector('.bm-dialog,.bm-media-view'))return;
 const uid=me.user_id,viewport=main.getBoundingClientRect();
 const unread=rows.filter(m=>m.sender_id!==uid&&(!m.expires_at||new Date(m.expires_at)>new Date())&&!m.beauty_mail_receipts?.some(x=>x.user_id===uid&&x.read_at)).filter(m=>{
  const el=$('bm-message-'+m.id);if(!el)return false;const rect=el.getBoundingClientRect();
  return Math.min(rect.bottom,viewport.bottom)-Math.max(rect.top,viewport.top)>=Math.min(20,rect.height);
 });
 if(!unread.length)return;
 markingRead=true;
 try{
  const ids=unread.map(m=>m.id);
  await Q(T('receipts').upsert(ids.map(message_id=>({message_id,user_id:uid})),{onConflict:'message_id,user_id',ignoreDuplicates:true}));
  if(e!==epoch||room?.id!==id||document.hidden||me?.user_id!==uid||root?.style.display!=='flex'||document.documentElement.classList.contains('ed-screen-locked'))return;
  const marked=await Q(T('receipts').update({read_at:new Date().toISOString()}).in('message_id',ids).eq('user_id',uid).is('read_at',null).select('message_id,read_at'));
  for(const rec of marked||[]){const m=rows.find(x=>x.id===rec.message_id);if(m){m.beauty_mail_receipts=(m.beauty_mail_receipts||[]).filter(x=>x.user_id!==uid);m.beauty_mail_receipts.push({user_id:uid,read_at:rec.read_at});const timer=$('bm-message-'+m.id)?.querySelector('.bm-message-timer');if(timer&&m.personal_timer_seconds>0)timer.dataset.deadline=String(Date.parse(rec.read_at)+m.personal_timer_seconds*1000);}}
 }finally{markingRead=false;}
}
async function sendMessage(){if(!room||busy||!input.value.trim())return;await sendTyped(input.value.trim(),'text');}

const MEDIA_BUCKET='beauty-mail-media',MAX_MEDIA=25*1024*1024;
const MIME_EXT={'image/jpeg':'jpg','image/png':'png','image/gif':'gif','image/webp':'webp','image/heic':'heic','image/heif':'heif','video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov','audio/webm':'webm','audio/mp4':'m4a','audio/mpeg':'mp3','audio/ogg':'ogg','audio/wav':'wav','audio/aac':'aac','audio/x-m4a':'m4a'};
function messagePreview(m){if(m?.personal_timer_seconds>0||m?.expires_at)return 'رسالة مؤقتة';return ({sticker:'💖 ملصق',audio:'🎙 رسالة صوتية',image:'📷 صورة',video:'🎥 فيديو'})[m?.media_type]||m?.body||'';}
async function sendTyped(body,kind='text',file=null){
 if(!room||!me||busy)return;const id=room.id,uid=me.user_id,replyId=reply?.id||null,timerChoice=timerPreference(room);busy=true;let path='',uploaded=false,committed=false;
 try{
  if(file){const mime=String(file.type||'').split(';')[0].toLowerCase(),ext=MIME_EXT[mime];if(!ext||!mime.startsWith(kind+'/'))throw Error('صيغة الملف غير مدعومة');if(file.size>MAX_MEDIA||!file.size)throw Error('الحد الأقصى للملف 25 MB');path=id+'/'+uid+'/'+crypto.randomUUID()+'.'+ext;notice.textContent='جاري رفع '+messagePreview({media_type:kind})+'…';await Q(db().storage.from(MEDIA_BUCKET).upload(path,file,{contentType:mime,upsert:false}));uploaded=true;body=path;}
  if(room?.id!==id||me?.user_id!==uid)throw Error('تغيرت المحادثة، أعد المحاولة');
  await Q(T('messages').insert({room_id:id,sender_id:uid,body,media_type:kind,reply_id:replyId,personal_timer_seconds:timerChoice.seconds,timer_mode:timerChoice.mode}));committed=true;
  if(kind==='text')input.value='';reply=null;quote.hidden=true;notice.textContent='';mediaPanel.hidden=true;
 }catch(e){if(uploaded&&!committed)await db().storage.from(MEDIA_BUCKET).remove([path]);throw e;}finally{busy=false;}
 await refreshThread();main.scrollTop=main.scrollHeight;
}
function toggleMediaPanel(){if(!room||busy||recording||recordPending)return;mediaPanel.hidden=!mediaPanel.hidden;if(mediaPanel.hidden)return;mediaPanel.replaceChildren(B('📷 صورة',()=>pickMedia('image')),B('🎥 فيديو',()=>pickMedia('video')),B('💖 ملصقات',openStickerPicker));}
function pickMedia(kind){if(!room||busy)return;const id=room.id;const f=N('input');f.type='file';f.accept=kind+'/*';f.hidden=true;root.append(f);f.onchange=safe(async()=>{try{if(f.files?.[0]&&room?.id===id)await sendTyped('',kind,f.files[0]);}finally{f.remove();}});f.addEventListener('cancel',()=>f.remove(),{once:true});f.click();}
function openStickerPicker(){if(typeof stickers==='undefined')throw Error('مكتبة الملصقات غير متاحة');const id=room?.id;const {overlay,box}=dialog('الملصقات');const tabs=N('div','bm-sticker-tabs'),grid=N('div','bm-sticker-grid');const categories={romantic:'حب ورومانسية',funny:'مضحك',sad:'حزين',sports:'رياضة',cats:'قطط',hi:'تحية',action:'أكشن',mixed:'منوعة'};function draw(cat){grid.replaceChildren();for(const url of [...new Set(stickers[cat]||[])]){const b=B('',async()=>{if(room?.id!==id)return;overlay.remove();await sendTyped(url,'sticker');});const img=N('img');img.src=url;img.loading='lazy';img.alt=categories[cat];b.append(img);grid.append(b);}for(const btn of tabs.children)btn.style.color=btn.dataset.cat===cat?'#d8bd83':'';}for(const [cat,title] of Object.entries(categories)){const b=B(title,()=>draw(cat));b.dataset.cat=cat;tabs.append(b);}box.append(tabs,grid);draw('romantic');}
function cancelRecording(){if(!recording)return;const r=recording;r.cancelled=true;if(r.rec.state!=='inactive')r.rec.stop();else r.stream.getTracks().forEach(t=>t.stop());}
async function toggleRecording(){
 if(recording){if(recording.rec.state!=='inactive')recording.rec.stop();return;}
 if(!room||busy||recordPending)return;if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw Error('المتصفح لا يدعم التسجيل الصوتي');
 const id=room.id;recordPending=true;let stream=null;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});if(room?.id!==id||root.style.display!=='flex'){stream.getTracks().forEach(t=>t.stop());return;}
  const mime=['audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg'].find(x=>MediaRecorder.isTypeSupported(x));const rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
  const r={rec,stream,chunks:[],cancelled:false,started:Date.now(),timer:null};recording=r;
  rec.ondataavailable=e=>{if(e.data.size)r.chunks.push(e.data);};
  rec.onstop=()=>{clearInterval(r.timer);stream.getTracks().forEach(t=>t.stop());if(recording===r)recording=null;recordBar.hidden=true;form.hidden=!room;
   if(!r.cancelled&&root.style.display==='flex'&&room?.id===id&&r.chunks.length){const blob=new Blob(r.chunks,{type:rec.mimeType||r.chunks[0].type});safe(()=>sendTyped('','audio',blob))();}};
  rec.onerror=()=>{r.cancelled=true;clearInterval(r.timer);stream.getTracks().forEach(t=>t.stop());recording=null;recordBar.hidden=true;form.hidden=!room;error('تعذر تسجيل الصوت');};
  mediaPanel.hidden=true;form.hidden=true;recordBar.hidden=false;const timer=N('span','','🔴 00:00');recordBar.replaceChildren(timer,B('إلغاء',cancelRecording,'danger'),B('إرسال',toggleRecording));
  rec.start(250);r.timer=setInterval(()=>{const s=Math.floor((Date.now()-r.started)/1000);timer.textContent='🔴 '+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');if(s>=180&&rec.state!=='inactive')rec.stop();},250);
 }catch(e){stream?.getTracks().forEach(t=>t.stop());throw e;}finally{recordPending=false;}
}
async function signedMedia(path,m=null){const timed=!!(m?.personal_timer_seconds>0||m?.expires_at);if(timed){const first=m.sender_id===me?.user_id?m.created_at:m.beauty_mail_receipts?.find(x=>x.user_id===me?.user_id)?.read_at;const end=m.expires_at?Date.parse(m.expires_at):first?Date.parse(first)+m.personal_timer_seconds*1000:0;const ttl=end?Math.ceil((end-Date.now())/1000):m.personal_timer_seconds;if(ttl<=0)throw Error('انتهى مؤقت الرسالة');const data=await Q(db().storage.from(MEDIA_BUCKET).createSignedUrl(path,Math.max(1,Math.min(300,ttl))));return data.signedUrl;}const cached=mediaUrls.get(path);if(cached&&cached.until>Date.now())return cached.url;const data=await Q(db().storage.from(MEDIA_BUCKET).createSignedUrl(path,300));mediaUrls.set(path,{url:data.signedUrl,until:Date.now()+240000});return data.signedUrl;}
function showMediaImage(src,messageId){const overlay=N('div','bm-media-view');if(messageId)overlay.dataset.messageId=String(messageId);const img=N('img');img.src=src;img.alt='صورة';overlay.append(img,B('✕',()=>overlay.remove()));overlay.onclick=e=>{if(e.target===overlay)overlay.remove();};root.append(overlay);}
function appendMessageMedia(b,m){
 const kind=m.media_type||'text';
 if(kind==='text'){b.append(N('div','',m.body));return;}
 if(kind==='sticker'){if(/^https:\/\/media\.giphy\.com\/media\/[A-Za-z0-9]+\/giphy\.gif$/.test(m.body)){const img=N('img','bm-sticker-image');img.src=m.body;img.alt='ملصق';b.append(img);}else b.append(N('div','','ملصق غير متاح'));return;}
 const holder=N('div','bm-media-placeholder',messagePreview(m)+' · تحميل…');b.append(holder);
 const load=async()=>{try{const src=await signedMedia(m.body,m);if(!holder.isConnected)return;
 const el=N(kind==='image'?'img':kind,kind==='audio'?'bm-attachment-audio':'bm-attachment');el.src=src;
 if(kind==='image'){el.alt='صورة مرفقة';el.onclick=()=>showMediaImage(el.src,m.id);}else{el.controls=true;el.preload='metadata';el.playsInline=true;}
 el.addEventListener('error',()=>{if(!holder.isConnected)return;mediaUrls.delete(m.body);holder.replaceChildren(B('إعادة تحميل المرفق',load));},{once:true});
 holder.replaceChildren(el);
 }catch{if(holder.isConnected)holder.replaceChildren(B('إعادة تحميل المرفق',load));}};
 // Start after the bubble has been attached to the document.
 queueMicrotask(load);
}

function unlockAudio(){try{if(!ringCtx)ringCtx=new (window.AudioContext||window.webkitAudioContext)();if(ringCtx.state==='suspended')ringCtx.resume().catch(()=>{});}catch{}}
const activeRingNotes=new Set(),ringMuteMemory=new Map();
function ringMuteKey(){return 'beauty-mail-ring-muted-v1:'+normalizedName(me?.display_name||username).toLowerCase();}
function ringMuted(){const key=ringMuteKey();if(ringMuteMemory.has(key))return ringMuteMemory.get(key);try{return localStorage.getItem(key)==='1';}catch{return false;}}
function updateRingMuteButton(btn){const muted=ringMuted();btn.textContent=muted?'🔇 الرنين مكتوم للجميع · تشغيل':'🔔 كتم رنين جميع المكالمات';btn.setAttribute('aria-pressed',String(muted));btn.title='كتم رنين الاتصال الوارد والصادر لجميع الزملاء على هذا الجهاز';}
function ringMuteButton(){const btn=B('',()=>{toggleRingMute();},'bm-ring-mute');updateRingMuteButton(btn);return btn;}
function toggleRingMute(){
 const muted=!ringMuted(),key=ringMuteKey();ringMuteMemory.set(key,muted);try{localStorage.setItem(key,muted?'1':'0');}catch{}
 const mode=ringMode;stopRing();if(mode)ring(mode);
 document.querySelectorAll('.bm-ring-mute').forEach(updateRingMuteButton);
}
function stopRing(){clearInterval(ringTimer);ringTimer=null;ringMode='';for(const o of activeRingNotes){try{o.stop();}catch{}try{o.disconnect();}catch{}}activeRingNotes.clear();}
function ring(mode){
 if(ringMode===mode)return;stopRing();ringMode=mode;if(ringMuted())return;
 const tone=()=>{if(ringMuted()||!ringCtx||ringCtx.state!=='running')return;const t=ringCtx.currentTime;const notes=mode==='incoming'?[[740,0],[980,.23],[740,.46]]:[[440,0],[480,.28]];
 for(const [hz,offset] of notes){const o=ringCtx.createOscillator(),g=ringCtx.createGain();o.frequency.value=hz;g.gain.setValueAtTime(.0001,t+offset);g.gain.exponentialRampToValueAtTime(.06,t+offset+.025);g.gain.exponentialRampToValueAtTime(.0001,t+offset+.2);o.connect(g);g.connect(ringCtx.destination);activeRingNotes.add(o);o.onended=()=>{activeRingNotes.delete(o);try{o.disconnect();g.disconnect();}catch{}};o.start(t+offset);o.stop(t+offset+.21);}
 };tone();ringTimer=setInterval(tone,mode==='incoming'?1800:2500);
}
window.addEventListener('storage',e=>{if(e.key!==ringMuteKey())return;ringMuteMemory.delete(e.key);const mode=ringMode;stopRing();if(mode)ring(mode);document.querySelectorAll('.bm-ring-mute').forEach(updateRingMuteButton);});
let edCallMeter=null,edCallClock=null,edCallContext=null,edCallStarted=0;
const edAudioNodes=new Map();
function stopCallMeter(){clearInterval(edCallMeter);clearInterval(edCallClock);for(const x of edAudioNodes.values())try{x.source.disconnect();}catch{}edAudioNodes.clear();if(edCallContext){edCallContext.close().catch(()=>{});edCallContext=null;}}
function monitorCallAudio(key,s,local){if(!s.getAudioTracks().length)return;try{if(!edCallContext)edCallContext=new (window.AudioContext||window.webkitAudioContext)();edCallContext.resume().catch(()=>{});const old=edAudioNodes.get(key);if(old)old.source.disconnect();const source=edCallContext.createMediaStreamSource(s),analyser=edCallContext.createAnalyser();analyser.fftSize=256;source.connect(analyser);edAudioNodes.set(key,{source,analyser,stream:s,local:!!local,buffer:new Uint8Array(analyser.fftSize)});}catch{}}
function callView(c,waiting=false){
 stopCallMeter();callBox?.remove();callBox=N('div','bm-call ed-call');const h=N('h3','',roomTitle(c.room));const state=N('p','ed-call-state',waiting?'مكالمة واردة':c.mode==='video'?'مكالمة فيديو':'مكالمة صوتية');
 const orb=N('div','ed-call-orb');orb.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)orb.append(N('i'));const face=N('span','ed-call-face',roomTitle(c.room).slice(0,1));if(c.room.kind==='direct'){const name=roomTitle(c.room),p=mailVisitors.find(v=>normalizedName(v.username)===normalizedName(name));if(typeof editorialAvatarUrl==='function'){const photo=N('img');photo.alt='';photo.src=editorialAvatarUrl(p?.photo_url,name);photo.onerror=()=>photo.remove();face.append(photo);}}orb.append(face);
 callMedia=N('div','media');const controls=N('div','ed-call-controls');callBox.append(orb,h,state,callMedia,controls,ringMuteButton());
 if(c.mode==='video'&&!waiting)orb.hidden=true;
 if(waiting){controls.append(B('قبول',async()=>{unlockAudio();const x=invite;if(!x)return;invite=null;stopRing();await joinCall(x.call,x.room);},'ed-accept'),B('رفض',()=>{ignored.add(c.id);invite=null;stopRing();stopCallMeter();callBox?.remove();callBox=null;},'danger'));}
 else{
  edCallStarted=Date.now();const clock=N('small','ed-call-clock','00:00');state.after(clock);edCallClock=setInterval(()=>{if(!clock.isConnected){clearInterval(edCallClock);return;}const n=Math.floor((Date.now()-edCallStarted)/1000);clock.textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');},1000);
  const mic=B('الميكروفون',()=>{const tracks=stream?.getAudioTracks()||[];const on=!tracks.some(t=>t.enabled);tracks.forEach(t=>t.enabled=on);mic.setAttribute('aria-pressed',String(!on));mic.textContent=on?'الميكروفون':'الميكروفون مكتوم';});controls.append(mic);
  if(c.mode==='video'){const cam=B('الكاميرا',()=>{const tracks=stream?.getVideoTracks()||[];const on=!tracks.some(t=>t.enabled);tracks.forEach(t=>t.enabled=on);cam.setAttribute('aria-pressed',String(!on));cam.textContent=on?'الكاميرا':'الكاميرا متوقفة';});controls.append(cam);}
  const mini=B('تصغير',()=>{const compact=callBox.classList.toggle('ed-call-mini');mini.textContent=compact?'تكبير':'تصغير';});controls.append(mini,B('إنهاء',leaveCall,'danger'));
  let smooth=0;edCallMeter=setInterval(()=>{if(!orb.isConnected){stopCallMeter();return;}let max=0;for(const x of edAudioNodes.values()){if(!x.stream.getAudioTracks().some(t=>t.enabled&&!t.muted&&t.readyState==='live'))continue;x.analyser.getByteTimeDomainData(x.buffer);let sum=0;for(const v of x.buffer)sum+=((v-128)/128)**2;max=Math.max(max,Math.sqrt(sum/x.buffer.length));}const level=Math.min(1,Math.max(0,max-.012)*5);smooth=smooth*.55+level*.45;orb.style.setProperty('--ed-level',String(smooth));callBox?.style.setProperty('--ed-voice-level',String(smooth));callBox?.classList.toggle('ed-speaking',smooth>.08);},75);
 }document.body.append(callBox);
}
function putMedia(key,s,local=false){if(!callMedia)return;let m=callMedia.querySelector('[data-peer="'+CSS.escape(key)+'"]');if(!m){m=N(s.getVideoTracks().length?'video':'audio');m.dataset.peer=key;m.autoplay=true;m.playsInline=true;m.muted=local;callMedia.append(m);}m.srcObject=s;m.play().catch(()=>{});monitorCallAudio(key,s,local);}
async function startCall(mode){if(call||invite||!room)return;unlockAudio();if(mode==='video'&&!video)throw Error('الفيديو معطل من الإعدادات');if(room.members.length>8)throw Error('المكالمة تدعم حتى 8 أعضاء');const existing=(await Q(T('calls').select('*').eq('room_id',room.id).order('created_at',{ascending:false}).limit(10)))||[];for(const c of existing){const members=await liveMembers(c.id);if(members.length){await joinCall(c,room);return;}}const c=await Q(T('calls').insert({room_id:room.id,initiator_id:me.user_id,mode}).select().single());try{await joinCall(c,room);}catch(e){await T('calls').delete().eq('id',c.id);throw e;}}
async function liveMembers(id){return await Q(T('call_members').select('*').eq('call_id',id).gt('heartbeat_at',new Date(Date.now()-18000).toISOString()))||[];}
async function joinCall(c,r){if(callBusy||call)return;callBusy=true;try{if(c.mode==='video'&&!video)throw Error('الفيديو معطل');if(!navigator.mediaDevices?.getUserMedia||!window.Peer)throw Error('الاتصال يحتاج HTTPS ومتصفحاً يدعم الميكروفون');stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:c.mode==='video'});const id='bm-'+crypto.randomUUID();peer=new Peer(id,{host:'0.peerjs.com',port:443,secure:true});await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('تعذر الاتصال بخادم المكالمات')),12000);peer.once('open',()=>{clearTimeout(timer);resolve();});peer.once('error',e=>{clearTimeout(timer);reject(e);});});call={...c,room:r,peerId:id};await Q(T('call_members').insert({call_id:c.id,user_id:me.user_id,peer_id:id}));peer.on('call',async mc=>{try{const ms=await liveMembers(c.id);if(!call||call.id!==c.id||!ms.some(x=>x.peer_id===mc.peer&&x.user_id!==me.user_id)){mc.close();return;}if(connections.has(mc.peer)){mc.close();return;}bindPeer(mc);mc.answer(stream);}catch{mc.close();}});callView(call);if(c.mode==='video')putMedia(id,stream,true);else monitorCallAudio(id,stream,true);ring('outgoing');await syncCalls();}catch(e){await leaveCall();throw e;}finally{callBusy=false;}}
function bindPeer(mc){connections.set(mc.peer,mc);mc.on('stream',s=>{stopRing();putMedia(mc.peer,s);});const clean=()=>{const meter=edAudioNodes.get(mc.peer);if(meter){try{meter.source.disconnect();}catch{}edAudioNodes.delete(mc.peer);}connections.delete(mc.peer);callMedia?.querySelector('[data-peer="'+CSS.escape(mc.peer)+'"]')?.remove();};mc.on('close',clean);mc.on('error',clean);}
async function leaveCall(){stopCallMeter();const c=call;call=null;invite=null;stopRing();for(const v of connections.values())try{v.close();}catch{}connections.clear();if(peer){peer.destroy();peer=null;}stream?.getTracks().forEach(t=>t.stop());stream=null;callBox?.remove();callBox=null;callMedia=null;if(c&&me){await T('call_members').delete().eq('call_id',c.id).eq('user_id',me.user_id);ignored.add(c.id);}}
async function syncCalls(){if(!me||callBusy||callSyncBusy||document.documentElement.classList.contains('ed-screen-locked'))return;callSyncBusy=true;try{if(call){resetInactivityTimer();const c=call;const config=await Q(T('config').select('video_enabled').eq('id',1).maybeSingle());if(c.mode==='video'&&!config?.video_enabled){await leaveCall();return;}const r=await Q(T('rooms').select('id').eq('id',c.room_id).maybeSingle());if(!r){await leaveCall();return;}await Q(T('call_members').update({heartbeat_at:new Date().toISOString()}).eq('call_id',c.id).eq('user_id',me.user_id));const roster=await liveMembers(c.id);if(call!==c)return;const others=roster.filter(x=>x.user_id!==me.user_id);for(const [id,mc] of connections)if(!others.some(x=>x.peer_id===id))mc.close();for(const p of others)if(c.peerId<p.peer_id&&!connections.has(p.peer_id)&&peer?.open)bindPeer(peer.call(p.peer_id,stream));if(others.length)stopRing();return;}
 const rs=await Q(T('rooms').select('*'))||[];rooms=rs;if(!rs.length)return;const cs=await Q(T('calls').select('*').in('room_id',rs.map(r=>r.id)).gt('created_at',new Date(Date.now()-8*3600000).toISOString()).order('created_at',{ascending:false}).limit(30))||[];if(invite){const live=await liveMembers(invite.call.id);if(live.length)return;invite=null;stopRing();callBox?.remove();callBox=null;}
 for(const c of cs){if(ignored.has(c.id)||c.initiator_id===me.user_id||(c.mode==='video'&&!video))continue;const roster=await liveMembers(c.id);if(roster.length&&!roster.some(x=>x.user_id===me.user_id)){const r=rs.find(r=>r.id===c.room_id);invite={call:c,room:r};callView({...c,room:r},true);ring('incoming');break;}}}finally{callSyncBusy=false;}}
async function settings(){const modal=$('settings-modal');if(!modal||modal.style.display!=='flex')return;const box=modal.querySelector('.modal-box');if(!box)return;let row=$('bm-video-setting');if(!row){row=N('div');row.id='bm-video-setting';row.className='ed-admin-video';row.style.cssText='padding:12px;border-top:1px solid #494237;color:#d8bd83';const target=$('ed-admin-video-slot');if(target)target.append(row);else box.append(row);}row.replaceChildren();const p=await profile();if(!p?.is_admin){row.append(N('p','','مكالمات الفيديو: تتطلب حساب مدير موثق في البريد.'));return;}const cfg=await Q(T('config').select('video_enabled').eq('id',1).single());const l=N('label'),c=N('input');c.type='checkbox';c.checked=cfg.video_enabled;l.append(c,N('span','',' تفعيل مكالمات الفيديو'));row.append(l);c.onchange=safe(async()=>{const old=!c.checked;c.disabled=true;try{const updated=await Q(T('config').update({video_enabled:c.checked}).eq('id',1).select('video_enabled').single());video=updated.video_enabled;c.checked=video;}catch(e){c.checked=old;error(e);alert('لم يتم حفظ الإعداد');}finally{c.disabled=false;}});}
async function syncUnread(){
 if(!me||document.hidden)return;
 const uid=me.user_id;
 const rs=await Q(T('rooms').select('id'))||[];let total=0;
 if(rs.length){
  const ms=await Q(T('messages').select('id,room_id,beauty_mail_receipts(user_id,read_at)').in('room_id',rs.map(r=>r.id)).neq('sender_id',me.user_id).order('created_at',{ascending:false}).limit(200))||[];
  const undelivered=ms.filter(m=>!m.beauty_mail_receipts?.some(x=>x.user_id===me.user_id));
  if(document.hidden||me?.user_id!==uid)return;
  if(undelivered.length)await Q(T('receipts').upsert(undelivered.map(m=>({message_id:m.id,user_id:uid})),{onConflict:'message_id,user_id',ignoreDuplicates:true}));
  total=ms.filter(m=>!m.beauty_mail_receipts?.some(x=>x.user_id===me.user_id&&x.read_at)).length;
 }
 const badge=$('msg-badge'),button=$('msg-btn-main');if(badge){badge.textContent=String(total);badge.style.display=total?'flex':'none';}button?.classList.toggle('pulse-active',total>0);unreadMsgs=total;
}
async function backgroundTick(){
 if(backgroundBusy||!username||document.documentElement.classList.contains('ed-screen-locked'))return;
 const staff=$('staff-moments-interface');
 const mailOpen=root?.isConnected&&root.style.display==='flex';
 if(!mailOpen&&staff?.style.display!=='flex'&&!call)return;
 backgroundBusy=true;
 try{
  if(!me||me.display_name!==normalizedName(username)){if(Date.now()-lastIdentityFailure<60000)return;try{me=await ensureIdentity();}catch(e){lastIdentityFailure=Date.now();return;}if(!me)return;await directory();}
  await syncUnread();
  if(!mailOpen){await Promise.all([directory(),syncCalls()]);}
 }catch(e){console.warn('Coworker background',e?.message);}finally{backgroundBusy=false;}
}
setInterval(backgroundTick,4500);document.addEventListener('visibilitychange',()=>{if(!document.hidden)safe(backgroundTick)();});
$('staff-moments-interface')?.addEventListener('pointerdown',unlockAudio);
window.signOutCoworkerMail=async()=>{clearEditorialTyping();++epoch;clearInterval(poll);poll=null;staffEntryCode='';cancelRecording();mediaUrls.clear();cacheUid='';rooms=[];rows=[];people=[];mailVisitors=[];mailSummaries.clear();try{await leaveCall();}finally{try{await db().auth.signOut({scope:'local'});}finally{me=null;room=null;reply=null;input&&(input.value='');main?.replaceChildren();root?.querySelectorAll('.bm-dialog,.bm-media-view,.bm-action-menu').forEach(el=>el.remove());if(root)root.style.display='none';}}};
const originalNameLogin=window.setUsername;
const nameInput=$('username-input');
const aField=N('input');aField.id='beauty-a-pin';aField.type='password';aField.autocomplete='off';aField.className='decoy-input';aField.hidden=true;
if(nameInput){
 nameInput.after(aField);
 const refreshAdminField=()=>{const a=normalizedName(nameInput.value)==='A';aField.hidden=!a;if(a)aField.placeholder='رمز المدير';else aField.value='';};
 nameInput.addEventListener('input',refreshAdminField);
 new MutationObserver(()=>{if($('name-modal').style.display==='flex')refreshAdminField();}).observe($('name-modal'),{attributes:true,attributeFilter:['style']});
}
let editorialLoginBusy=false;
if(typeof originalNameLogin==='function')window.setUsername=async function(){
 if(editorialLoginBusy)return false;
 const name=normalizedName(nameInput?.value);if(!name){alert('يجب كتابة اسم!');return false;}
 editorialLoginBusy=true;
 const button=$('name-modal')?.querySelector('button[onclick="setUsername()"]');
 if(button)button.disabled=true;
 try{
  if(name==='A'){
   await requireStaffEntry(name);
   let remembered=false;try{remembered=localStorage.getItem('beauty_staff_remembered_name_v1')==='A';}catch{}
   const existing=remembered?await profile('A'):null;
   if(!existing){const pin=aField.value.trim();if(!/^\d{4}$/.test(pin)){alert('أدخل رمز المدير');return false;}me=await loginAdminWithPin(pin);}
   nameInput.value='A';aField.value='';
   const saved=await originalNameLogin();if(saved&&username==='A'){try{localStorage.setItem('beauty_staff_remembered_name_v1','A');}catch{}safe(backgroundTick)();}
   return saved;
  }
  if(nameInput)nameInput.value=name;
  const saved=await originalNameLogin();
  if(saved&&username===name)safe(backgroundTick)();
  return saved;
 }catch(e){alert(e.message||'تعذر التحقق من الحساب');return false;}
 finally{editorialLoginBusy=false;if(button)button.disabled=false;}
};
window.refreshCoworkerDirectory=async()=>{
 const name=username,p=await profile(name);if(!p||username!==name)return;
 me=p;renderSig='';
 if(root?.isConnected&&root.style.display==='flex'){
  if(room){await directory();await refreshThread();}
  else{if(listLoading){setTimeout(safe(()=>window.refreshCoworkerDirectory()),400);return;}await refreshList();}
 }else await directory();
};
window.openCoworkerMail=safe(open);window.closeCoworkerMail=()=>{cancelRecording();mediaUrls.clear();cacheUid='';rooms=[];rows=[];people=[];mailVisitors=[];mailSummaries.clear();if(root?.isConnected){root.style.display='none';clearInterval(poll);room=null;me=null;}};
const modal=$('settings-modal');if(modal)new MutationObserver(()=>{if(modal.style.display==='flex')safe(settings)();}).observe(modal,{attributes:true,attributeFilter:['style']});
const edCallStyle=N('style');edCallStyle.textContent=`.bm-call.ed-call{background:radial-gradient(ellipse at 50% 20%,#493747,#151b24 55%,#11151b)!important;gap:12px!important;align-items:center;text-align:center}.ed-call-orb{position:relative;display:grid;place-items:center;width:132px;height:132px;margin:36px auto 22px;flex:none;--ed-level:0}.ed-call-orb[hidden]{display:none!important}.ed-call-orb i{position:absolute;inset:0;border:1px solid #dfc49b;border-radius:50%;opacity:.5;transform:scale(calc(1 + var(--ed-level)*.6));transition:transform .1s}.ed-call-orb i:nth-child(2){inset:-12px;opacity:.3;transform:scale(calc(1 + var(--ed-level)*.8))}.ed-call-orb i:nth-child(3){inset:-24px;opacity:.15;transform:scale(calc(1 + var(--ed-level)))}.ed-call-orb span{width:96px;height:96px;border:1px solid #dfc49b;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 25% 15%,#8d7473,#373341 55%,#181c25);font-size:36px;color:#f0d7ac}.ed-call-controls{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}.ed-call-controls button[aria-pressed=true]{opacity:.55}.ed-call-controls button.danger{background:#803f50;color:white}.ed-call-controls button.ed-accept{background:#38644e;color:#fff}.ed-call-clock{color:#c8c0ba;font-variant-numeric:tabular-nums}.bm-call.ed-call-mini{inset:auto 12px calc(12px + env(safe-area-inset-bottom)) 12px!important;width:auto!important;max-height:30vh!important;padding:12px!important;border:1px solid #dfc49b55;border-radius:18px!important;box-shadow:0 8px 30px #0008}.ed-call-mini .ed-call-orb,.ed-call-mini .media,.ed-call-mini .bm-ring-mute{display:none!important}.ed-call-mini h3{font-size:16px!important;margin:0!important}.ed-call-mini .ed-call-state{display:none!important}.ed-call-mini .ed-call-controls{gap:4px}.ed-call-mini .ed-call-controls button{font-size:11px;padding:6px}.ed-call-mini .ed-call-clock{margin:0}@media(prefers-reduced-motion:reduce){.ed-call-orb i{transition:none!important}}`;document.head.append(edCallStyle);
const edSimpleTimerCss=N('style');edSimpleTimerCss.textContent="#bm-root .ed-timer-sheet{position:relative;display:flex!important;flex-direction:column;gap:13px!important;background:linear-gradient(145deg,#2b2937,#161c26)!important;border:1px solid #d7b78b66!important;border-radius:24px!important;padding:21px 16px!important;width:min(100%,390px)!important;max-height:85dvh!important;overflow:auto!important}#bm-root .ed-timer-sheet h3{font-size:20px!important;color:#f2d8b0!important;padding-inline-end:35px}#bm-root .ed-timer-close{position:absolute;top:12px;inset-inline-end:12px;width:35px;min-height:35px!important;padding:0!important;font-size:23px!important;border:0!important;background:transparent!important}#bm-root .ed-timer-modes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}#bm-root .ed-timer-modes button,#bm-root .ed-timer-durations button{border-radius:13px!important;padding:10px 4px!important;background:#161b25!important;color:#c6bbc6!important;border:1px solid #d7b78b33!important}#bm-root .ed-timer-sheet button.selected{background:#d9bc9330!important;border-color:#e3c69a!important;color:#f5dcb5!important}#bm-root .ed-timer-durations{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}#bm-root .ed-timer-duration-title{color:#d9bd95;font-size:12px}#bm-root .ed-timer-hint{font-size:12px!important;line-height:1.7;color:#bdb1c0!important;margin:0!important}#bm-root .ed-timer-save{background:linear-gradient(135deg,#f0d6ac,#b99770)!important;color:#251d18!important;border:0!important;border-radius:14px!important;padding:12px!important;font-weight:700!important}#bm-root .ed-timer-sheet [hidden]{display:none!important}#bm-root .ed-timer-static{color:#e9cda6;padding:8px}#bm-root .ed-timer-custom{width:100%}";document.head.append(edSimpleTimerCss);

const personalCountdownStyle=N('style');personalCountdownStyle.textContent='#bm-root .bm-personal-timer{width:auto;min-width:30px;color:#e3c89e;font-size:11px}#bm-root .bm-message-timer{font-variant-numeric:tabular-nums}#bm-root .bm-expiring{opacity:0;filter:blur(5px);transform:translateY(-5px);transition:opacity .35s,filter .35s,transform .35s;pointer-events:none}';document.head.append(personalCountdownStyle);setInterval(()=>{if(root?.style.display!=='flex')return;for(const el of root.querySelectorAll('.bm-message-timer')){const end=Number(el.dataset.deadline);if(!end){el.textContent=' · ⏱ عند المشاهدة';continue;}const left=Math.max(0,Math.ceil((end-Date.now())/1000));el.textContent=' · ⏱ '+timerLabel(left);if(!left){const b=el.closest('.bm-bubble');if(b&&!b.classList.contains('bm-expiring')){const msgId=b.id.replace('bm-message-','');for(const overlay of root.querySelectorAll('.bm-media-view,.bm-action-menu'))if(overlay.dataset.messageId===msgId)overlay.remove();for(const media of b.querySelectorAll('audio,video')){media.pause();media.removeAttribute('src');media.load();}b.replaceChildren();b.classList.add('bm-expiring','el-time-dust');b.setAttribute('aria-hidden','true');setTimeout(()=>b.remove(),350);}}}},250);
window.addEventListener('pagehide',()=>{stopRing();stream?.getTracks().forEach(t=>t.stop());peer?.destroy();});
})();