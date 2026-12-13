/* Workspace privacy and appearance. No changes to magazine content or entry gate. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const defaults={idle:30,background:true,quiet:false,theme:'auto',arrival:true,signature:'pearl'};
let settings={...defaults},locked=false,lastActivity=Date.now(),idleTimer,warningTimer,previousPeople=null,lastToastAt=0;
function accountKey(){return 'editorial-preferences:'+String(typeof username==='undefined'?'':username);}
function read(){try{const saved=JSON.parse(localStorage.getItem(accountKey())||'{}');const p={...defaults,...saved};if(!saved.themeChosen&&(!saved.theme||saved.theme==='twilight'))p.theme='auto';return p;}catch{return {...defaults};}}
function store(){try{localStorage.setItem(accountKey(),JSON.stringify(settings));}catch{}}
function active(){return !!(typeof username!=='undefined'&&username)||$('name-modal')?.style.display==='flex';}
function clearTimers(){clearTimeout(idleTimer);clearTimeout(warningTimer);document.documentElement.classList.remove('ed-idle-warning');}
function showMagazine(){
 document.documentElement.classList.add('ed-screen-locked');
 const content=$('public-content'),search=$('search-wrapper'),field=$('header-search');
 if(content)content.style.display='block';if(search)search.style.display='flex';if(field)field.value='';
 for(const el of document.querySelectorAll('.modal-overlay,.bm-call,.bm-dialog,.bm-media-view,#bm-root,#chat-interface,#private-chat-interface,#visitors-sidebar,#avatar-view-modal,#story-viewer,#staff-account-panel,#notif-dropdown,#editorial-preferences'))el.style.display='none';
 for(const media of document.querySelectorAll('audio,video')){try{media.pause();const s=media.srcObject;if(s&&typeof s.getTracks==='function')s.getTracks().forEach(t=>t.stop());}catch{}}
}
function clearLocalSession(){
 try{if(typeof clearStaffRememberedName==='function')clearStaffRememberedName();}catch{}
 try{const key='sb-wcjpptcrcaxmiyltcirz-auth-token';localStorage.removeItem(key);localStorage.removeItem(key+'-code-verifier');}catch{}
}
function lock(reason='idle'){
 if(locked||!active())return;
 locked=true;clearTimers();restoreAdminPanel();showMagazine();
 try{if(typeof clearStaffRememberedName==='function')clearStaffRememberedName();}catch{}
 try{clearTimeout(inactivityTimer);}catch{}
 try{if(typeof presenceChannel!=='undefined'&&presenceChannel)presenceChannel.unsubscribe();}catch{}
 try{sessionStorage.setItem('editorial-reload-required','1');}catch{}
 const finish=()=>{clearLocalSession();if(!document.hidden)location.replace(location.href.split('#')[0]);};
 let done=false;const once=()=>{if(done)return;done=true;finish();};
 try{Promise.resolve(window.signOutCoworkerMail?.()).catch(()=>{}).finally(once);}catch{once();}
 setTimeout(once,1800);
}
function schedule(){
 clearTimers();if(locked||!active())return;
 settings=read();const n=Number(settings.idle);
 if(![0,10,30,60,120,300].includes(n)||!n)return;
 const remaining=n*1000-(Date.now()-lastActivity);
 if(remaining<=0){lock();return;}
 warningTimer=setTimeout(()=>{if(!locked&&active())document.documentElement.classList.add('ed-idle-warning');},Math.max(0,remaining-5000));
 idleTimer=setTimeout(()=>lock(),remaining);
}
function activity(e){if(locked||!active()||document.hidden||e?.isTrusted===false)return;lastActivity=Date.now();schedule();}
window.executeSmartExit=function(){lock('legacy');};
window.resetInactivityTimer=function(){/* network/media heartbeats never extend actual user inactivity */};
window.startInactivityTimer=function(){lastActivity=Date.now();schedule();};
for(const event of ['pointerdown','pointermove','keydown','touchstart','touchmove','wheel','input'])document.addEventListener(event,activity,{passive:true,capture:true});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){settings=read();if(active()&&settings.background)lock('background');}
 else if(locked){clearLocalSession();location.replace(location.href.split('#')[0]);}
 else schedule();
});
window.addEventListener('pagehide',()=>{if(active()){settings=read();if(settings.background){lock('pagehide');}}});
window.addEventListener('pageshow',e=>{if(e.persisted){if(locked){clearLocalSession();location.replace(location.href.split('#')[0]);}else if(active())lock('restore');}});
window.addEventListener('popstate',()=>{if(active())lock('history');});
try{sessionStorage.removeItem('editorial-reload-required');}catch{}
const css=document.createElement('style');css.textContent=`
html.ed-screen-locked #staff-moments-interface,html.ed-screen-locked #bm-root,html.ed-screen-locked #chat-interface,html.ed-screen-locked #private-chat-interface,html.ed-screen-locked .modal-overlay,html.ed-screen-locked .bm-call,html.ed-screen-locked .bm-dialog,html.ed-screen-locked #visitors-sidebar,html.ed-screen-locked #avatar-view-modal,html.ed-screen-locked #story-viewer,html.ed-screen-locked #staff-account-panel,html.ed-screen-locked #notif-dropdown,html.ed-screen-locked #editorial-preferences,html.ed-screen-locked .bm-media-view{display:none!important}
html.ed-screen-locked #public-content{display:block!important}html.ed-screen-locked #search-wrapper{display:flex!important}
html.ed-idle-warning #staff-moments-interface,html.ed-idle-warning #bm-root{box-shadow:inset 0 0 40px #c6a77b30!important}
#staff-moments-interface,#bm-root,.bm-call{--ed-gold:#dfc39a;--ed-ambient:#382c3c;--ed-secondary:#18332f;background:radial-gradient(ellipse at 100% 0,var(--ed-ambient),transparent 44%),radial-gradient(ellipse at 0 100%,var(--ed-secondary),transparent 55%),#11141a!important}
#staff-moments-interface #moments-scroll-container,#bm-root .bm-main{background:transparent!important}
#staff-moments-interface .staff-luxe-bottom,#bm-root .bm-bottom-nav{background:linear-gradient(135deg,#25242d,#141820)!important;border-color:#d5b78a33!important}
#staff-moments-interface .staff-luxe-bottom button.active,#bm-root .bm-bottom-nav button.active{background:#c7a77618!important;color:#dfc39a!important;box-shadow:inset 0 2px #dfc39a!important}
#staff-moments-interface .moment-card,#staff-moments-interface .staff-story-card,#staff-moments-interface .staff-compose-card,#notif-dropdown{background:linear-gradient(145deg,#27252f,#171b22)!important;border:1px solid #d5b78a33!important;border-radius:17px!important}
#staff-moments-interface .staff-section-title small{color:#dfc39a!important;letter-spacing:2px}
#bm-root .bm-bubble{background:#292b36!important;color:#f4efe9!important;border:1px solid #ffffff0e!important;border-radius:16px 4px 16px 16px!important}
#bm-root .bm-bubble.bm-mine{background:linear-gradient(135deg,#e8d0a8,#b09672)!important;color:#211c17!important;border-radius:4px 16px 16px 16px!important}
#bm-root .bm-bubble.bm-mine .bm-message-options{color:#342b20!important}
#bm-root .bm-head,#bm-root .bm-compose{background:#181a22!important;border-color:#d5b78a33!important}
#bm-root .bm-compose input{background:#10131a!important;color:#eee!important;border-color:#d5b78a33!important}
.bm-call h3{font-size:24px!important;color:#efd8b2!important}.bm-call button{border-radius:14px!important}.bm-call .media video{border-radius:17px!important}
#editorial-preferences{position:fixed;inset:0;z-index:300010;display:flex;flex-direction:column;background:#141720;color:#efe5d5;direction:rtl;font-family:Tajawal,Arial,sans-serif;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
#editorial-preferences header{padding:16px;display:flex;align-items:center;gap:12px;border-bottom:1px solid #d5b78a33}
#editorial-preferences main{padding:18px;overflow:auto;max-width:660px;width:100%;margin:auto;flex:1}
#editorial-preferences h3{font-size:14px;font-weight:500;color:#dfc39a;margin:18px 0 8px}
#editorial-preferences label,#editorial-preferences .ed-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px;background:#20232d;border-bottom:1px solid #ffffff0a;border-radius:10px;margin:5px 0}
#editorial-preferences button,#editorial-preferences select{background:#252832;color:#f1ddbc;border:1px solid #d5b78a33;padding:10px;border-radius:10px;font:inherit}
#editorial-preferences input{accent-color:#dfc39a}
#editorial-preferences small{display:block;color:#aaa5ad;line-height:1.6;margin-top:4px}
html.ed-reduced #staff-moments-interface *,html.ed-reduced #bm-root *,html.ed-reduced .bm-call *{animation:none!important;transition:none!important}
@media(prefers-reduced-motion:reduce){#staff-moments-interface *,#bm-root *,.bm-call *{animation:none!important;transition:none!important}}
`;document.head.append(css);
function editorialPhase(hour=new Date().getHours()){return hour>=5&&hour<11?'dawn':hour>=11&&hour<17?'emerald':hour>=17&&hour<21?'twilight':'midnight';}
const editorialPalettes={dawn:['#a36e55','#416b75','#29212e','#f7cfa4'],emerald:['#386955','#225963','#152b2c','#c6e8be'],twilight:['#73506e','#514168','#221a32','#f1c0d7'],midnight:['#252e65','#1b3c53','#101523','#bfd6ff']};
function applyTheme(){
 const phase=settings.theme==='auto'?editorialPhase():editorialPalettes[settings.theme]?settings.theme:editorialPhase();
 const p=editorialPalettes[phase];
 for(const el of document.querySelectorAll('#staff-moments-interface,#bm-root,.bm-call,#editorial-preferences,#notif-dropdown,#staff-account-panel')){
 if(el.dataset.elPhase!==phase){el.dataset.elPhase=phase;el.style.setProperty('--ed-ambient',p[0]);el.style.setProperty('--ed-secondary',p[1]);el.style.setProperty('--el-base',p[2]);el.style.setProperty('--el-accent',p[3]);}
 }
 document.documentElement.classList.toggle('ed-reduced',settings.quiet);
}
window.editorialSignature=()=>['pearl','moon','rose','butterfly','diamond','aurora'].includes(settings.signature)?settings.signature:'pearl';
window.editorialVisualPhase=()=>settings.theme==='auto'?editorialPhase():editorialPalettes[settings.theme]?settings.theme:editorialPhase();
let adminPanelHome=null;
function restoreAdminPanel(){
 const modal=$('settings-modal');
 if(modal&&adminPanelHome){modal.style.display='none';modal.classList.remove('ed-admin-inline');const {parent,next}=adminPanelHome;if(next?.parentNode===parent)parent.insertBefore(modal,next);else parent.append(modal);adminPanelHome=null;}
}
function closePreferences(p){restoreAdminPanel();p?.remove();}
async function mountAdminPreferences(p){
 const name=String(typeof username==='undefined'?'':username);
 if(name!=='A'||!await window.isVerifiedBeautyAdmin?.()||!p.isConnected||locked||String(username)!==name)return;
 const slot=p.querySelector('#ed-admin-slot'),modal=$('settings-modal');if(!slot||!modal)return;
 const panel=document.createElement('details');panel.className='ed-admin-details';
 const summary=document.createElement('summary');const icon=document.createElement('span');icon.className='ed-admin-shield';icon.textContent='♜';
 const text=document.createElement('span');const title=document.createElement('b');title.textContent='إعدادات الإدارة';const sub=document.createElement('small');sub.textContent='المدير فقط · الصلاحيات والتحكم بالموقع';text.append(title,sub);summary.append(icon,text);panel.append(summary);slot.append(panel);
 adminPanelHome={parent:modal.parentNode,next:modal.nextSibling};panel.append(modal);modal.classList.add('ed-admin-inline');modal.style.display='none';
 panel.addEventListener('toggle',async()=>{if(!panel.open){modal.style.display='none';return;}if(locked||!p.isConnected||!await window.isVerifiedBeautyAdmin?.()||!panel.open){panel.open=false;modal.style.display='none';return;}
  modal.style.display='flex';if(typeof populateSettingsUI==='function')populateSettingsUI();if(typeof checkAdminStatus==='function')await checkAdminStatus();
 });
}
window.closeEditorialAdminSettings=()=>{const panel=$('settings-modal')?.closest('.ed-admin-details');if(panel){panel.open=false;return true;}return false;};
function openPreferences(){
 if(locked||!active()||!username)return;settings=read();closePreferences($('editorial-preferences'));
 const p=document.createElement('section');p.id='editorial-preferences';p.innerHTML='<header><button data-action="close" aria-label="رجوع">‹</button><b>الإعدادات</b></header><main><h3>حماية الشاشة</h3><label><span>القفل عند عدم الاستخدام<small>العودة إلى المجلة عند انتهاء المدة</small></span><select data-key="idle"><option value="10">10 ثوانٍ</option><option value="30">30 ثانية</option><option value="60">دقيقة</option><option value="120">دقيقتان</option><option value="300">5 دقائق</option><option value="0">إيقاف</option></select></label><label><span>الحماية عند مغادرة الصفحة<small>تنهي الجلسة والمكالمات عند الانتقال إلى تطبيق آخر</small></span><input type="checkbox" data-key="background"></label><button class="ed-row" data-action="lock" style="width:100%">العودة للمجلة وقفل الجلسة</button><h3>المظهر</h3><label><span>الأجواء</span><select data-key="theme"><option value="auto">تلقائي حسب الوقت</option><option value="twilight">الشفق</option><option value="dawn">الفجر</option><option value="emerald">الزمرد</option><option value="midnight">منتصف الليل</option></select></label><label><span>بصمتك الضوئية<small>تظهر في هويتك على هذا الجهاز</small></span><select data-key="signature"><option value="pearl">اللؤلؤة</option><option value="moon">القمر</option><option value="rose">الوردة</option><option value="butterfly">الفراشة</option><option value="diamond">الألماس</option><option value="aurora">الشفق</option></select></label><label><span>تقليل الحركة</span><input type="checkbox" data-key="quiet"></label><label><span>تنبيه حضور الزملاء</span><input type="checkbox" data-key="arrival"></label><h3>الحساب</h3><button class="ed-row" data-action="profile" style="width:100%">الملف الشخصي والحالة</button><div id="ed-admin-slot"></div></main>';
 document.body.append(p);applyTheme();
 for(const el of p.querySelectorAll('[data-key]')){const k=el.dataset.key;if(el.type==='checkbox')el.checked=!!settings[k];else el.value=String(settings[k]);}
 p.addEventListener('change',e=>{const k=e.target.dataset.key;if(!k)return;settings[k]=e.target.type==='checkbox'?e.target.checked:k==='idle'?Number(e.target.value):e.target.value;if(k==='theme')settings.themeChosen=true;store();applyTheme();activity();});
 p.addEventListener('click',e=>{const a=e.target.closest('[data-action]')?.dataset.action;if(a==='close')closePreferences(p);if(a==='lock')lock('manual');if(a==='profile'){closePreferences(p);if(typeof openAvatarModal==='function')openAvatarModal(username,userPhoto||'');}if(a==='admin'){const panel=p.querySelector('.ed-admin-details');if(panel)panel.open=true;}});
 mountAdminPreferences(p).catch(()=>{});
}
window.openEditorialPreferences=openPreferences;
const originalAdminSettings=window.checkSettingsAccess;
window.checkSettingsAccess=async function(){
 if(locked||!active())return;
 try{if(!await window.isVerifiedBeautyAdmin?.()){openPreferences();return;}
 openPreferences();
 }catch{openPreferences();}
};
function arrival(){
 const bar=$('staff-online-bubbles');if(!bar||locked||!active()||document.hidden)return;
 const people=new Map();for(const node of bar.children){const img=node.querySelector('img')||(node.tagName==='IMG'?node:null);const name=(node.querySelector('span')?.textContent||node.getAttribute('title')||img?.getAttribute('title')||img?.getAttribute('alt')||'').trim();if(name&&name!=='أنت'&&name!==String(typeof username==='undefined'?'':username))people.set(name,img);}
 if(previousPeople&&!settings.quiet&&settings.arrival!==false&&Date.now()-lastToastAt>4000){const fresh=[...people.keys()].filter(n=>!previousPeople.has(n));if(fresh.length){lastToastAt=Date.now();const t=document.createElement('div');t.className='ed-presence-toast';t.setAttribute('role','status');const ring=document.createElement('span');ring.textContent=fresh[0].slice(0,1);const txt=document.createElement('span');txt.textContent=fresh[0]+' متصل الآن';t.append(ring,txt);document.body.append(t);setTimeout(()=>t.remove(),2800);}}
 previousPeople=people;
}
const bar=$('staff-online-bubbles');if(bar)new MutationObserver(arrival).observe(bar,{childList:true});
const arrivalCss=document.createElement('style');arrivalCss.textContent='.ed-presence-toast{position:fixed;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(86vw,340px);padding:11px 15px;display:flex;align-items:center;gap:10px;direction:rtl;background:#272632f5;border:1px solid #d9bd9166;border-radius:15px;color:#e9d5b5;z-index:20005;pointer-events:none;box-shadow:0 6px 24px #0006}.ed-presence-toast span:first-child{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;border:1px solid #dfc39a;box-shadow:0 0 13px #d9bd9155}.ed-screen-locked .ed-presence-toast{display:none!important}';document.head.append(arrivalCss);
const originalAccount=window.openStaffAccountMenu;
window.openStaffAccountMenu=function(){if(typeof originalAccount!=='function')return;originalAccount.apply(this,arguments);const panel=$('staff-account-panel');if(!panel)return;const buttons=[...panel.querySelectorAll('button')];const b=buttons.find(x=>x.textContent.trim()==='الإعدادات');if(b)b.onclick=()=>{panel.remove();openPreferences();};const returnBtn=buttons.find(x=>x.textContent.trim()==='العودة للمجلة');if(returnBtn)returnBtn.onclick=()=>lock('manual');};
let wasActive=false;
setInterval(()=>{const nowActive=active();if(nowActive&&!wasActive&&!locked){settings=read();lastActivity=Date.now();applyTheme();schedule();arrival();}if(nowActive&&!locked)applyTheme();if(!nowActive&&wasActive){clearTimers();previousPeople=null;}wasActive=nowActive;},500);
})();
