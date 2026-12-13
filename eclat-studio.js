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
mast.append(node('div','el-mast-mark','É'),brand);
staff.prepend(mast);
const moods={dawn:{title:'ضوء الصباح',subtitle:'بداية جديدة، وأفكار تستحق أن تُروى.',greeting:'صباح الخير',symbol:'sunrise'},emerald:{title:'نبض النهار',subtitle:'لحظات صغيرة تصنع يوماً جميلاً.',greeting:'نهارك جميل',symbol:'sun'},twilight:{title:'أفق المساء',subtitle:'بين هدوء المساء ودفء اللقاء.',greeting:'مساء الخير',symbol:'twilight'},midnight:{title:'سكون الليل',subtitle:'لحظات هادئة، ورفقة لا تغيب.',greeting:'أهلاً في هدوء الليل',symbol:'moon'}};
function phase(){const h=new Date().getHours();return window.editorialVisualPhase?.()||(h>=5&&h<11?'dawn':h>=11&&h<17?'emerald':h>=17&&h<21?'twilight':'midnight');}
function hero(cls,kicker,title,desc){
 const box=node('section',cls),art=node('div','el-celestial');
 art.setAttribute('aria-hidden','true');art.append(node('i','el-celestial-globe'),node('i','el-celestial-ring'),node('i','el-celestial-ring el-ring-two'),node('i','el-celestial-spark'),node('i','el-horizon'));
 const content=node('div','el-hero-content');content.append(node('span','el-kicker',kicker),node('h2','',title),node('p','',desc));
 const footer=node('div','el-hero-foot');footer.append(node('span','el-phase-name'),node('time','el-local-time'));
 box.append(art,content,footer);return box;
}
function updateHero(box,person=''){const key=phase(),m=moods[key]||moods.midnight,d=new Date();if(box.dataset.mood!==key){box.dataset.mood=key;box.querySelector('.el-phase-name').textContent=m.title;if(person){box.querySelector('h2').textContent=m.greeting+'، '+person;box.querySelector('p').textContent=m.subtitle;}}else if(person&&box.dataset.person!==person){box.querySelector('h2').textContent=m.greeting+'، '+person;}box.dataset.person=person;const t=box.querySelector('time'),value=d.toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'});if(t.textContent!==value)t.textContent=value;}
const welcome=hero('el-welcome','THE DAILY EDIT','أهلاً بك','مساحة للإبداع والتواصل مع زملائك.');
scroll.prepend(welcome);
const peopleTitle=staff.querySelector('.staff-section-title h2');if(peopleTitle)peopleTitle.textContent='نبض الزملاء';
const feedTitle=staff.querySelector('.staff-feed-heading h3');if(feedTitle)feedTitle.textContent='معرض اليوميات';
const feedSub=staff.querySelector('.staff-feed-heading small');if(feedSub)feedSub.textContent='لحظات الفريق';
function color(name){let hash=0;for(const c of name)hash=(hash*31+c.codePointAt(0))|0;return ['#ecc29a','#cda7de','#8edbc9','#f1a4b9','#9dbcf4','#e8d28c'][Math.abs(hash)%6];}
function presence(){const bar=$('staff-online-bubbles');if(!bar)return;for(const item of bar.children){const name=item.querySelector('span')?.textContent?.trim()||'';item.style.setProperty('--el-person',color(name==='أنت'?String(typeof username==='undefined'?'':username):name));item.classList.add('el-presence-person');if(name&&name!=='أنت')item.setAttribute('title',name);}}
const bar=$('staff-online-bubbles');if(bar){new MutationObserver(presence).observe(bar,{childList:true});presence();}
let welcomedName='';
function welcomeEntrance(name){
 if(welcomedName===name||!logged()||!visible(staff))return;
 welcomedName=name;
 if(document.documentElement.classList.contains('ed-reduced')||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 staff.querySelector('.el-entrance')?.remove();
 const scene=node('div','el-entrance'),sky=node('div','el-entrance-sky'),rings=node('div','el-entrance-rings'),identity=node('div','el-entrance-identity');
 scene.dataset.mood=phase();scene.style.setProperty('--el-person',color(name));
 scene.setAttribute('aria-hidden','true');sky.setAttribute('aria-hidden','true');
 for(let i=0;i<32;i++){const light=node('i','el-entrance-star');const angle=i*137.508*Math.PI/180,r=20+(i*37%100);light.style.setProperty('--x',Math.cos(angle)*r+'px');light.style.setProperty('--y',Math.sin(angle)*r+'px');light.style.setProperty('--delay',(i%9)*.035+'s');light.style.setProperty('--size',(i%4+1)+'px');sky.append(light);}
 for(let i=0;i<4;i++){const ring=node('i','el-entrance-ring');ring.style.setProperty('--ring',i);rings.append(ring);}
 const orb=node('div','el-entrance-emblem'),letter=node('span','',signatureGlyphs[window.editorialSignature?.()||'pearl']||name.trim().slice(0,1).toUpperCase()||'É');orb.dataset.signature=window.editorialSignature?.()||'pearl';
 orb.append(letter);
 const img=$('current-user-avatar-moment');if(img?.complete&&img.naturalWidth>0&&img.src&&typeof userPhoto!=='undefined'&&userPhoto){const photo=node('img');photo.alt='';photo.src=img.src;photo.onerror=()=>photo.remove();orb.append(photo);}
 identity.append(orb,node('small','el-entrance-label','É C L A T'),node('div','el-entrance-greeting',(moods[phase()]||moods.midnight).greeting),node('strong','el-entrance-name',name),node('span','el-entrance-caption','أهلاً بك في مساحة عملك'));
 scene.append(sky,rings,identity,node('div','el-entrance-horizon'));
 staff.append(scene);
 const remove=()=>scene.remove();setTimeout(()=>scene.classList.add('el-entrance-depart'),2050);setTimeout(remove,2700);
 scene.addEventListener('click',remove,{once:true});
}
const signatureGlyphs={pearl:'◉',moon:'☾',rose:'❋',butterfly:'🦋',diamond:'◇',aurora:'✧'};
const constellation=node('div','el-constellation');const skyLabel=node('span','el-sky-label','سماء النشاط'),skyStars=node('div','el-sky-stars');const skyStatus=node('span','el-sky-status','');const skyCount=node('span','el-sky-count','');const skyHeader=node('div','el-sky-header');skyHeader.append(skyLabel,skyCount);constellation.append(skyHeader,skyStars,skyStatus);welcome.after(constellation);
let lastSky='';
function syncConstellation(){
 if(!logged()||!visible(staff))return;
 const sig=window.editorialSignature?.()||'pearl';welcome.dataset.signature=sig;
 const emblem=staff.querySelector('.el-entrance-emblem');if(emblem){emblem.dataset.signature=sig;const letter=emblem.querySelector('span');if(letter)letter.textContent=signatureGlyphs[sig]||'É';}
 const bar=$('staff-online-bubbles'),names=[...bar?.children||[]].map(item=>item.querySelector('span')?.textContent?.trim()).filter(Boolean);
 for(const item of bar?.children||[]){if(item.querySelector('span')?.textContent?.trim()==='أنت'){item.dataset.signature=sig;if(!item.querySelector('.el-signature-mark')){const mark=node('i','el-signature-mark',signatureGlyphs[sig]);mark.setAttribute('aria-hidden','true');item.append(mark);}else{const mark=item.querySelector('.el-signature-mark');if(mark.textContent!==signatureGlyphs[sig])mark.textContent=signatureGlyphs[sig];}}}
 const activity=Number($('notify-badge')?.textContent)||0;
 const posts=$('moments-feed')?.querySelectorAll('.moment-card[id]').length||0;
 const key=JSON.stringify([names,activity,posts,sig]);if(key===lastSky)return;lastSky=key;
 skyStars.replaceChildren();skyCount.textContent=names.length+' متصل الآن';skyStatus.textContent=posts+' منشور ظاهر · '+activity+' تنبيه جديد';
 for(let i=0;i<Math.min(names.length,12);i++){const star=node('span','el-sky-star');star.style.setProperty('--star-color',color(names[i]));star.style.setProperty('--star-index',String(i));star.title=names[i];star.setAttribute('aria-label',names[i]);skyStars.append(star);}
 if(names.length===0)skyStars.append(node('span','el-sky-quiet','السماء هادئة الآن'));
 constellation.dataset.active=String(Math.min(activity,5));
}
setInterval(syncConstellation,1500);
let wasOpen=false,lastName='';
function syncStaff(){if(!logged()||!visible(staff)){wasOpen=false;return;}const name=String(username);if(!wasOpen||lastName!==name){updateHero(welcome,name);welcome.style.setProperty('--el-person',color(name));staff.classList.remove('el-enter');void staff.offsetWidth;staff.classList.add('el-enter');setTimeout(()=>staff.classList.remove('el-enter'),1200);lastName=name;presence();welcomeEntrance(name);}updateHero(welcome,name);syncConstellation();wasOpen=true;}
new MutationObserver(syncStaff).observe(staff,{attributes:true,attributeFilter:['style']});
syncStaff();
setInterval(()=>{if(logged()){if(visible(staff))updateHero(welcome,String(username));const root=$('bm-root'),card=root?.querySelector('.el-mail-welcome');if(visible(root)&&card)updateHero(card);}},15000);
let mailObserver=null,mailRoot=null,seenMessages=new Set(),lastThread=false;
function syncMail(){const root=$('bm-root');if(!root||!logged()||!visible(root))return;const main=root.querySelector('.bm-main');if(!main)return;
 const list=$('bm-directory-list');
 if(list&&!main.querySelector('.el-mail-welcome')){const card=hero('el-mail-welcome','CORRESPONDENCE','المراسلات','كل حديث يبدأ بلحظة جميلة.');main.prepend(card);updateHero(card);}if(list){const card=main.querySelector('.el-mail-welcome');if(card)updateHero(card);}
 if(list)for(const av of list.querySelectorAll('.bm-contact-avatar')){const name=av.closest('.bm-contact-line')?.querySelector('.bm-contact-info b')?.textContent||'';av.style.setProperty('--el-person',color(name));}
 const thread=root.classList.contains('bm-thread');if(thread){const next=new Set();for(const b of main.querySelectorAll('.bm-bubble[id]')){next.add(b.id);if(lastThread&&!seenMessages.has(b.id)){b.classList.add('el-new-message');setTimeout(()=>b.classList.remove('el-new-message'),450);}}seenMessages=next;}else seenMessages.clear();lastThread=thread;
}
function attachMail(){const root=$('bm-root');if(!root||root===mailRoot)return;mailObserver?.disconnect();mailRoot=root;mailObserver=new MutationObserver(syncMail);mailObserver.observe(root,{childList:true,subtree:true});new MutationObserver(syncMail).observe(root,{attributes:true,attributeFilter:['style','class']});syncMail();}
new MutationObserver(attachMail).observe(document.body,{childList:true});attachMail();
function livingVeil(root){if(root&&!root.querySelector(':scope > .el-living-veil')){const veil=node('div','el-living-veil');veil.setAttribute('aria-hidden','true');root.prepend(veil);}}
livingVeil(staff);
new MutationObserver(()=>livingVeil($('bm-root'))).observe(document.body,{childList:true});
livingVeil($('bm-root'));
function motionAllowed(){return logged()&&!document.documentElement.classList.contains('ed-reduced')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;}
function lightTouch(e,b){if(!motionAllowed()||!b)return;const surface=b.closest('#staff-moments-interface,#bm-root,#notif-dropdown,#editorial-preferences,.bm-call');if(!surface)return;const r=surface.getBoundingClientRect(),br=b.getBoundingClientRect(),x=(e.detail?e.clientX:br.left+br.width/2)-r.left,y=(e.detail?e.clientY:br.top+br.height/2)-r.top;for(let i=0;i<5;i++){const particle=node('i','el-light-particle');particle.setAttribute('aria-hidden','true');particle.style.left=x+'px';particle.style.top=y+'px';const angle=i*2*Math.PI/5;particle.style.setProperty('--dx',Math.cos(angle)*(17+i*3)+'px');particle.style.setProperty('--dy',Math.sin(angle)*(17+i*3)+'px');surface.append(particle);setTimeout(()=>particle.remove(),700);}}
const feed=$('moments-feed');let existingCards=new Set(),feedReady=false;
function syncGallery(){if(!feed||!logged()||!visible(staff))return;const next=new Set();for(const card of feed.querySelectorAll('.moment-card[id]')){next.add(card.id);if(feedReady&&!existingCards.has(card.id)&&motionAllowed()){card.classList.add('el-fresh-card');setTimeout(()=>card.classList.remove('el-fresh-card'),650);}}existingCards=next;feedReady=true;}
if(feed)new MutationObserver(syncGallery).observe(feed,{childList:true});
const allowed='#staff-moments-interface button,#bm-root button,#notif-dropdown button,#editorial-preferences button,.bm-call button,#staff-account-panel button';
document.addEventListener('click',e=>{if(!logged())return;const b=e.target.closest(allowed);if(!b||b.disabled||!b.isConnected)return;b.classList.remove('el-touched');void b.offsetWidth;b.classList.add('el-touched');lightTouch(e,b);setTimeout(()=>b.classList.remove('el-touched'),550);},true);
for(const id of ['msg-badge','notify-badge']){const badge=$(id);if(!badge)continue;let last=Number(badge.textContent)||0;new MutationObserver(()=>{const n=Number(badge.textContent)||0;if(logged()&&n>last){const b=badge.closest('button');if(b){b.classList.remove('el-alert');void b.offsetWidth;b.classList.add('el-alert');setTimeout(()=>b.classList.remove('el-alert'),7500);}}last=n;}).observe(badge,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['style']});}
})();
