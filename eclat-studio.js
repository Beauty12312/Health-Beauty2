/* Visual enhancement only — never intercepts search, registration or authentication. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const staff=$('staff-moments-interface'),scroll=$('moments-scroll-container');
if(!staff||!scroll)return;
const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
const logged=()=>!document.documentElement.classList.contains('ed-screen-locked')&&typeof username!=='undefined'&&!!username;
const visible=el=>el&&el.style.display==='flex';
const symbols={settings:'<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="m10 2-.6 2.3-2 .9-2.1-1.1-2.2 2.2 1.1 2.1-.9 2L1 11v2l2.3.6.9 2-1.1 2.1 2.2 2.2 2.1-1.1 2 .9L10 22h3l.6-2.3 2-.9 2.1 1.1 2.2-2.2-1.1-2.1.9-2L22 13v-2l-2.3-.6-.9-2 1.1-2.1-2.2-2.2-2.1 1.1-2-.9L13 2Z"/>',home:'<path d="M3 11 12 3l9 8M5 10v11h14V10M9 21v-7h6v7"/>'};
function iconButton(label,key,action){const b=node('button','el-glass');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">'+symbols[key]+'</svg>';b.addEventListener('click',action);return b;}
const mast=node('header','el-mast'),brand=node('div','el-mast-brand');
brand.append(node('strong','','ÉCLAT'),node('small','','EDITORIAL STUDIO'));
mast.append(node('div','el-mast-mark','É'),brand,iconButton('الإعدادات','settings',()=>window.openEditorialPreferences?.()),iconButton('العودة للمجلة','home',()=>window.executeSmartExit?.()));
staff.prepend(mast);
function hero(cls,kicker,title,desc){const box=node('section',cls);box.append(node('div','el-orbit'),node('span','el-kicker',kicker),node('h2','',title),node('p','',desc));return box;}
const welcome=hero('el-welcome','THE DAILY EDIT','أهلاً بك','مساحة للإبداع والتواصل مع زملائك.');
scroll.prepend(welcome);
const peopleTitle=staff.querySelector('.staff-section-title h2');if(peopleTitle)peopleTitle.textContent='نبض الزملاء';
const feedTitle=staff.querySelector('.staff-feed-heading h3');if(feedTitle)feedTitle.textContent='معرض اليوميات';
const feedSub=staff.querySelector('.staff-feed-heading small');if(feedSub)feedSub.textContent='لحظات الفريق';
function color(name){let hash=0;for(const c of name)hash=(hash*31+c.codePointAt(0))|0;return ['#ecc29a','#cda7de','#8edbc9','#f1a4b9','#9dbcf4','#e8d28c'][Math.abs(hash)%6];}
function presence(){const bar=$('staff-online-bubbles');if(!bar)return;for(const item of bar.children){const name=item.querySelector('span')?.textContent?.trim()||'';item.style.setProperty('--el-person',color(name));}}
const bar=$('staff-online-bubbles');if(bar){new MutationObserver(presence).observe(bar,{childList:true});presence();}
let wasOpen=false,lastName='';
function syncStaff(){if(!logged()||!visible(staff)){wasOpen=false;return;}const name=String(username);if(!wasOpen||lastName!==name){const hour=new Date().getHours();welcome.querySelector('h2').textContent=(hour<12?'صباح الخير، ':hour<18?'أهلاً بك، ':'مساء الخير، ')+name;welcome.style.setProperty('--el-person',color(name));staff.classList.remove('el-enter');void staff.offsetWidth;staff.classList.add('el-enter');setTimeout(()=>staff.classList.remove('el-enter'),1200);lastName=name;presence();}wasOpen=true;}
new MutationObserver(syncStaff).observe(staff,{attributes:true,attributeFilter:['style']});
syncStaff();
let mailObserver=null,mailRoot=null,seenMessages=new Set(),lastThread=false;
function syncMail(){const root=$('bm-root');if(!root||!logged()||!visible(root))return;const main=root.querySelector('.bm-main');if(!main)return;
 const list=$('bm-directory-list');
 if(list&&!main.querySelector('.el-mail-welcome')){const card=hero('el-mail-welcome','CORRESPONDENCE','المراسلات','كل حديث يبدأ بلحظة جميلة.');main.prepend(card);}
 if(list)for(const av of list.querySelectorAll('.bm-contact-avatar')){const name=av.closest('.bm-contact-line')?.querySelector('.bm-contact-info b')?.textContent||'';av.style.setProperty('--el-person',color(name));}
 const thread=root.classList.contains('bm-thread');if(thread){const next=new Set();for(const b of main.querySelectorAll('.bm-bubble[id]')){next.add(b.id);if(lastThread&&!seenMessages.has(b.id)){b.classList.add('el-new-message');setTimeout(()=>b.classList.remove('el-new-message'),450);}}seenMessages=next;}else seenMessages.clear();lastThread=thread;
}
function attachMail(){const root=$('bm-root');if(!root||root===mailRoot)return;mailObserver?.disconnect();mailRoot=root;mailObserver=new MutationObserver(syncMail);mailObserver.observe(root,{childList:true,subtree:true});new MutationObserver(syncMail).observe(root,{attributes:true,attributeFilter:['style','class']});syncMail();}
new MutationObserver(attachMail).observe(document.body,{childList:true});attachMail();
const allowed='#staff-moments-interface button,#bm-root button,#notif-dropdown button,#editorial-preferences button,.bm-call button,#staff-account-panel button';
document.addEventListener('click',e=>{if(!logged())return;const b=e.target.closest(allowed);if(!b||b.disabled||!b.isConnected)return;b.classList.remove('el-touched');void b.offsetWidth;b.classList.add('el-touched');setTimeout(()=>b.classList.remove('el-touched'),550);},true);
for(const id of ['msg-badge','notify-badge']){const badge=$(id);if(!badge)continue;let last=Number(badge.textContent)||0;new MutationObserver(()=>{const n=Number(badge.textContent)||0;if(logged()&&n>last){const b=badge.closest('button');if(b){b.classList.remove('el-alert');void b.offsetWidth;b.classList.add('el-alert');setTimeout(()=>b.classList.remove('el-alert'),7500);}}last=n;}).observe(badge,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['style']});}
})();
