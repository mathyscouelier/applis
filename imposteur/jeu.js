// Jeu de l'imposteur : un seul téléphone passe de main en main.
{
const app=document.getElementById('app'),$=s=>app.querySelector(s),CLE='imposteur-1';
const rnd=n=>{const m=Math.floor(2**32/n)*n,t=new Uint32Array(1);do crypto.getRandomValues(t);while(t[0]>=m);return t[0]%n}; // tirage uniforme
const mix=a=>{a=[...a];for(let i=a.length;i>1;){const j=rnd(i--);[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const PAL=[['#d62f3a','#fff'],['#2459d6','#fff'],['#ffbe0b','#16181d'],['#0b7d7a','#fff'],['#7a35c9','#fff'],['#e8590c','#fff'],['#c0246f','#fff'],['#1f7a3d','#fff'],['#7fd1ff','#16181d'],['#5b4636','#fff'],['#ff9ec4','#16181d'],['#3d4657','#fff']];
let S={j:['Joueur 1','Joueur 2','Joueur 3','Joueur 4'],pts:{},ni:1,nw:0,lv:1,th:Object.keys(CARTES),mien:[],t:0,dc:'white',cache:false,wp:false,vus:[],m:null,ver:2};
try{const o=JSON.parse(localStorage.getItem(CLE)||'null');if(o){
 // Reprend les réglages, scores et cartes perso de la première version
 if(!o.ver){const w=o.v==='vide',n=o.n||1;o.ni=w?0:n;o.nw=w?n:0;o.lv=o.ec==='loin'?0:2;o.dc=o.ch===false?'non':'tous';
  if(Array.isArray(o.th)&&o.th.filter(t=>t!=='*').length>=9)o.th=[...Object.keys(CARTES),...o.th.filter(t=>t==='*')];
  if(o.m){const b=o.m.v==='vide';o.m.wh=b?o.m.imp:[];if(b)o.m.imp=[];if(['chance','fin'].includes(o.m.ph))o.m=null}
  o.ver=2;for(const k of['v','n','ec','ch'])delete o[k]}
 Object.assign(S,o)}}catch{}
const save=()=>{try{localStorage.setItem(CLE,JSON.stringify(S))}catch{}};
const noms=()=>S.j.map((n,i)=>n.trim()||'Joueur '+(i+1));
// Il faut au moins deux innocents au départ
const maxi=()=>S.j.length-2;
const borne=()=>{const x=maxi();S.ni=Math.max(0,Math.min(S.ni,x));S.nw=Math.max(0,Math.min(S.nw,x-S.ni));if(!(S.ni+S.nw))S.ni=1};
const conseil=n=>n<5?[1,0]:n<7?[1,1]:n<10?[2,1]:n<12?[3,1]:[3,2];
const NIV=[['Facile','Exemple : Crêpe et Ketchup. Cartes du même thème, sans lien direct. L\'intrus se repère vite.'],['Moyen','Exemple : Crêpe et Glace. Cartes de la même famille.'],['Difficile','Exemple : Crêpe et Gaufre. Cartes presque identiques. L\'intrus peut passer inaperçu.'],['Au hasard','Le niveau change à chaque partie, sans vous le dire.']];
// Familles d'un thème : tableau de groupes de cartes proches
const fam=t=>t==='*'?[S.mien]:Object.values(CARTES[t]||{}).map(f=>f.split(';').map(g=>g.split('/')));
const paires=t=>fam(t).flat();
const total=l=>l.flatMap(paires).reduce((n,g)=>n+g.length,0);
const themes=()=>S.th.filter(t=>paires(t).length);
let vu=false,montre=false,fin=0,reste=0,pause=false;

function tirage(){
 const tout=themes().flatMap(t=>fam(t).flatMap((f,fi)=>f.map(g=>({t,fi,f,g,k:g.join('/')}))));
 let l=tout.filter(x=>!S.vus.includes(x.k));if(!l.length){S.vus=S.vus.filter(k=>!tout.some(x=>x.k===k));l=tout}
 const x=l[rnd(l.length)],[a,b]=mix(x.g),lv=S.lv===3?rnd(3):S.lv;S.vus.push(x.k);
 const autres=(lv===0?fam(x.t).filter((_,i)=>i!==x.fi).flat():lv===1?x.f.filter(g=>g!==x.g):[]).flat().filter(c=>!x.g.includes(c));
 return{t:x.t,c:[a,autres.length?autres[rnd(autres.length)]:b]}}
function demarre(){
 borne();const n=S.j.length,o=mix([...Array(n).keys()]),{t,c}=tirage();S.j=noms();
 // Nombre caché : on tire au hasard combien d'intrus jouent vraiment, parmi ceux choisis
 let r=[...Array(S.ni).fill('i'),...Array(S.nw).fill('w')];if(S.cache)r=mix(r).slice(0,1+rnd(r.length));
 const imp=o.slice(0,r.length).filter((_,k)=>r[k]==='i'),wh=o.slice(0,r.length).filter((_,k)=>r[k]==='w');
 const dep=[...Array(n).keys()].filter(i=>S.wp||!wh.includes(i));
 S.m={ph:'passe',i:0,noms:S.j,imp,wh,t,c,cache:S.cache,out:[],prem:dep[rnd(dep.length)],tour:1};vu=montre=false;save();go()}
const M=()=>S.m,vivants=()=>M().noms.map((_,i)=>i).filter(i=>!M().out.includes(i)),estImp=i=>M().imp.includes(i),estW=i=>M().wh.includes(i),intrus=i=>estImp(i)||estW(i);
const pl=(n,t)=>`${n} ${t}${n>1&&t!=='Mr. White'?'s':''}`,compo=(i,w)=>[i?pl(i,'imposteur'):'',w?pl(w,'Mr. White'):''].filter(Boolean).join(' et ');
const ordre=()=>{const n=M().noms.length;return[...Array(n).keys()].map(k=>(M().prem+k)%n).filter(i=>!M().out.includes(i))};

const DOS='<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M8 22c20-10 34-4 52 4 18-8 32-14 52-4 0 30-10 46-28 46-14 0-18-14-24-14s-10 14-24 14C18 68 8 52 8 22z" fill="currentColor"/><path d="M26 36c8-5 18-3 22 5-8 5-18 3-22-5zM94 36c-8-5-18-3-22 5 8 5 18 3 22-5z" fill="var(--trou)"/></svg>';
function go(){const f={passe,parle,vote,sorti,chance,devine,choix,revoir:passe,fin:fini}[M()?.ph]||reglages;document.body.style.cssText='';f();eveil();scrollTo(0,0)}
const phase=p=>{M().ph=p;save();go()};
const peint=i=>{const[c,o]=PAL[i%PAL.length];document.body.style.cssText=`background:${c};color:${o};--trou:${c}`};

function reglages(){
 const P=(k,v,on,t)=>`<button class="pill" data-set="${k}:${v}" aria-pressed="${on}">${t}</button>`,n=S.j.length;borne();const[ci,cw]=conseil(n),pas=(k,v,t,p)=>`<div class="role"><span><b>${t}</b><small>${p}</small></span><span class="pas"><button data-pas="${k}:-1" ${S.ni+S.nw<=1&&v||!v?'disabled':''} aria-label="Un ${t} de moins">−</button><output>${v}</output><button data-pas="${k}:1" ${S.ni+S.nw>=maxi()?'disabled':''} aria-label="Un ${t} de plus">+</button></span></div>`;
 const sec=(t,p,b)=>`<section class="sec"><h2>${t}</h2>${p?`<p>${p}</p>`:''}${b}</section>`;
 const cumul=noms().map((x,i)=>[x,S.pts[x]||0,i]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
 app.innerHTML=`<a class="retour" href="../">Accueil</a><h1>Imposteur</h1><p class="s" style="font-size:17px">Tout le monde a la même carte, sauf les intrus. Démasquez-les.</p>
 ${sec('Joueurs',`${n} joueurs. Il en faut entre 3 et 12.`,`<div class="jo">${S.j.map((x,i)=>`<div><i style="background:${PAL[i%12][0]}"></i><input id="j${i}" data-j="${i}" value="${esc(x)}" maxlength="16" autocomplete="off" aria-label="Nom du joueur ${i+1}"><button data-moins="${i}" ${n<=3?'disabled':''} aria-label="Retirer ${esc(x)}">Retirer</button></div>`).join('')}</div>${n<12?'<button data-plus>Ajouter un joueur</button>':''}`)}
 ${cumul.length?sec('Scores','',`<p class="blk">${cumul.map(x=>`<span>${esc(x[0])} : ${x[1]}</span>`).join('')}</p><button data-zero>Remettre les scores à zéro</button>`):''}
 ${sec('Rôles',`Avec ${n} joueurs, ${maxi()} intrus au maximum. Conseillé : ${compo(ci,cw)}.`,`<div class="roles">${pas('ni',S.ni,'Imposteur','A une carte différente et ne le sait pas.')}${pas('nw',S.nw,'Mr. White','N\'a pas de carte. Il le sait et bluffe.')}</div>
 <p class="bilan"><span>${pl(n-S.ni-S.nw,'innocent')}</span>${S.ni?`<span class="i">${pl(S.ni,'imposteur')}</span>`:''}${S.nw?`<span class="w">${pl(S.nw,'Mr. White')}</span>`:''}</p>
 <div class="row">${S.ni===ci&&S.nw===cw?'':'<button data-conseil>Mettre les rôles conseillés</button>'}${S.ni+S.nw>1?P('cache',S.cache?0:1,S.cache,'Nombre caché'):''}</div>${S.cache&&S.ni+S.nw>1?`<p>Le jeu tire au sort entre 1 et ${S.ni+S.nw} intrus. Personne ne sait combien.</p>`:''}`)}
 ${S.ni?sec('Niveau',NIV[S.lv][1],`<div class="row">${NIV.map((x,k)=>P('lv',k,S.lv===k,x[0])).join('')}</div>`):''}
 ${sec('Thèmes des cartes',`${total(themes())} cartes en jeu.`,`<div class="row"><button data-tous>${themes().length>=Object.keys(CARTES).length?'Tout retirer':'Tout mettre'}</button>${Object.keys(CARTES).map(t=>`<button class="pill" data-th="${esc(t)}" aria-pressed="${S.th.includes(t)}">${t}</button>`).join('')}${S.mien.length?`<button class="pill" data-th="*" aria-pressed="${S.th.includes('*')}">Mes cartes (${S.mien.length})</button>`:''}</div>
 <details id="det"><summary>Ajouter mes propres cartes</summary><form id="add"><input id="c1" maxlength="30" placeholder="Carte 1" aria-label="Carte 1" autocomplete="off"><input id="c2" maxlength="30" placeholder="Carte 2, proche" aria-label="Carte 2" autocomplete="off"><button class="y">Ajouter</button></form><p class="blk">${S.mien.map((p,i)=>`<button class="it" data-del="${i}" aria-label="Supprimer ${esc(p.join(' et '))}">${esc(p.join(' / '))} ×</button>`).join('')}</p></details>`)}
 ${sec('Chrono du débat','',`<div class="row">${[[0,'Sans chrono'],[60,'1 min'],[120,'2 min'],[180,'3 min'],[300,'5 min']].map(([k,t])=>P('t',k,S.t===k,t)).join('')}</div>`)}
 ${sec('Dernière chance',{white:'Mr. White démasqué gagne seul s\'il devine la carte des innocents.',tous:'Tout intrus démasqué gagne seul s\'il devine la carte des innocents.',non:'Un intrus démasqué est simplement éliminé.'}[S.dc],`<div class="row">${P('dc','white',S.dc==='white','Mr. White')}${P('dc','tous',S.dc==='tous','Tous les intrus')}${P('dc','non',S.dc==='non','Personne')}</div>`)}
 ${S.nw?sec('Mr. White peut parler en premier',S.wp?'Plus dur pour lui, et l\'ordre ne donne aucun indice.':'Il ne commence jamais le premier tour.',`<div class="row">${P('wp',1,S.wp,'Oui')}${P('wp',0,!S.wp,'Non')}</div>`):''}
 <p style="margin:22px 0"><button data-sauve>Sauvegarder ou récupérer Imposteur</button></p>
 <div class="foot"><p>${n} joueurs, ${S.cache&&S.ni+S.nw>1?'intrus cachés':compo(S.ni,S.nw)}</p><button class="y" id="start" ${themes().length?'':'disabled'}>Jouer</button></div>`}

function passe(){const re=M().ph==='revoir',i=re?M().re:M().i,blanc=estW(i),mot=M().c[estImp(i)?1:0];peint(i);
 app.innerHTML=`<div id="play" class="plein"><div class="hd">${re?'<span></span>':'<button data-quit>Quitter</button>'}<span>${re?'Revoir':`${i+1} sur ${M().noms.length}`}</span></div>
 <div class="milieu"><p>${montre?'Retiens ta carte, puis cache-la':vu?'Carte cachée':'Passe le téléphone à'}</p><h1>${esc(M().noms[i])}</h1>
 <button class="carte ${montre?blanc?'face blanc':'face':''}" data-carte aria-label="${montre?'Cacher la carte':'Voir ma carte'}">${montre?(blanc?'<b>Mr. White</b><small>Tu n\'as pas de carte. Bluffe !</small>':`<b>${esc(mot)}</b>`):DOS+`<small>${vu?'Touche pour revoir':'Touche pour voir ta carte'}</small>`}</button></div>
 ${re?`<button class="gros" data-ph="parle" ${montre?'disabled':''}>Retour au débat</button>`:`<button class="gros" data-suite ${vu&&!montre?'':'disabled'}>${i+1<M().noms.length?'Joueur suivant':'Commencer le débat'}</button>`}</div>`}
function choix(){app.innerHTML=`<div id="play"><div class="hd"><button data-ph="parle">Retour au débat</button><span></span></div><h1>Qui a oublié sa carte&nbsp;?</h1><div class="qui">${vivants().map(i=>`<button data-re="${i}" style="background:${PAL[i%12][0]};color:${PAL[i%12][1]}">${esc(M().noms[i])}</button>`).join('')}</div></div>`}
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function parle(){if(S.t&&!reste&&!fin){reste=S.t;pause=false}
 const o=ordre();app.innerHTML=`<div id="play"><div class="hd"><button data-quit>Quitter</button><span>Tour ${M().tour}</span></div>
 <h1>${esc(M().noms[o[0]])} commence</h1><p>Chacun dit un mot sur sa carte, sans la nommer. Restez vagues : les intrus vous écoutent.</p><p class="bilan">${M().cache?'<span>Nombre d\'intrus caché</span>':`<span>Encore en jeu : ${compo(vivants().filter(estImp).length,vivants().filter(estW).length)}</span>`}</p>
 ${S.t?`<div class="chrono"><b id="tps">${mmss(reste)}</b><button data-pause>${pause?'Reprendre':'Pause'}</button></div>`:''}
 <ol class="ordre">${o.map(i=>`<li style="--c:${PAL[i%12][0]};--o:${PAL[i%12][1]}">${esc(M().noms[i])}</li>`).join('')}</ol>
 <button class="y gros" data-ph="vote">Passer au vote</button><button data-ph="choix">Revoir une carte oubliée</button></div>`}
setInterval(()=>{if(M()?.ph!=='parle'||!S.t||pause||!reste||document.hidden)return;reste--;const t=$('#tps');if(t)t.textContent=reste?mmss(reste):'Votez !';if(!reste){fin=1;navigator.vibrate?.(400)}},1000);
function vote(){app.innerHTML=`<div id="play"><div class="hd"><button data-ph="parle">Retour au débat</button><span>Tour ${M().tour}</span></div><h1>Qui est l'intrus&nbsp;?</h1><p>À trois, montrez tous quelqu'un du doigt. Touchez ensuite le joueur le plus désigné.</p>
 <div class="qui">${vivants().map(i=>`<button data-acc="${i}" style="background:${PAL[i%12][0]};color:${PAL[i%12][1]}">${esc(M().noms[i])}</button>`).join('')}</div><button data-egal>Égalité, on refait un tour</button></div>`}
const role=i=>estImp(i)?'était un imposteur':estW(i)?'était Mr. White':'était innocent';
function sorti(){const i=M().der,r=vivants().filter(intrus).length;app.innerHTML=`<div id="play" class="plein"><div></div><div class="milieu"><p>${esc(M().noms[i])}</p><h1>${role(i)}</h1>${M().rate?`<p>« ${esc(M().rate)} » : ce n'est pas la bonne carte.</p>`:''}<p>${M().cache?'Il reste au moins un intrus.':`Encore en jeu : ${compo(vivants().filter(estImp).length,vivants().filter(estW).length)}.`}</p></div><button class="y gros" data-tour>Tour suivant</button></div>`}
// Dernier intrus démasqué : la carte peut être montrée, le groupe juge
function chance(){const i=M().der;app.innerHTML=`<div id="play" class="plein"><div></div><div class="milieu"><p>${esc(M().noms[i])}</p><h1>${role(i)}</h1><p>Dernière chance : dis à voix haute la carte des innocents.</p><button class="carte ${montre?'face':''}" data-carte>${montre?`<b>${esc(M().c[0])}</b>`:DOS+'<small>Touche après sa réponse</small>'}</button></div><div class="row"><button class="grow gros" data-dev="0" ${montre?'':'disabled'}>Il s'est trompé</button><button class="y grow gros" data-dev="1" ${montre?'':'disabled'}>Il a trouvé</button></div></div>`}
// Il reste des intrus : la réponse est écrite et vérifiée sans dévoiler la carte
function devine(){const i=M().der;app.innerHTML=`<div id="play" class="plein"><div></div><div class="milieu"><p>${esc(M().noms[i])}</p><h1>${role(i)}</h1><p>Dernière chance : écris la carte des innocents. Le jeu vérifie sans la montrer.</p><form id="dev"><input id="rep" maxlength="40" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Ta réponse" aria-label="Ta réponse"><button class="y gros">Valider</button></form></div><button data-passe>Je ne sais pas</button></div>`}
const norm=t=>t.replace(/œ/gi,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/^(les?|la|l|une?|des|du) /,'');
const dist=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]};
const juste=(t,c)=>{const a=norm(t),b=norm(c);return!!a&&(a===b||dist(a,b)<=(b.length>9?2:b.length>4?1:0)&&a!==norm(M().c[1]))};
// g : 'civ' innocents, 'imp' intrus, 'seul' un intrus a deviné la carte
function gagne(g){const m=M();m.g=g;m.noms.forEach((x,i)=>{const w=g==='civ'?!intrus(i):g==='seul'?i===m.der:intrus(i);if(w)S.pts[x]=(S.pts[x]||0)+(g==='civ'?1:2)});phase('fin')}
function fini(){const m=M(),L=l=>l.map(i=>esc(m.noms[i])).join(', '),nb=m.imp.length+m.wh.length,l=m.noms.map(x=>[x,S.pts[x]||0]).sort((a,b)=>b[1]-a[1]);
 app.innerHTML=`<div id="play"><h1>${m.g==='civ'?'Les innocents gagnent':m.g==='seul'?`${esc(m.noms[m.der])} gagne seul`:nb>1?'Les intrus gagnent':m.wh.length?'Mr. White gagne':'L\'imposteur gagne'}</h1>${m.g==='seul'?'<p>Il a deviné la carte des innocents.</p>':''}
 <p>${m.imp.length?`${m.imp.length>1?'Imposteurs':'Imposteur'} : <b>${L(m.imp)}</b>`:''}${m.imp.length&&m.wh.length?'<br>':''}${m.wh.length?`Mr. White : <b>${L(m.wh)}</b>`:''}</p>
 <div class="${m.imp.length?'deux':''}"><div class="carte face" ${m.imp.length?'':'style="aspect-ratio:auto;width:100%;min-height:120px;box-shadow:none"'}><small>Carte des innocents</small><b>${esc(m.c[0])}</b></div>${m.imp.length?`<div class="carte face imp"><small>Carte ${m.imp.length>1?'des imposteurs':'de l\'imposteur'}</small><b>${esc(m.c[1])}</b></div>`:''}</div>
 <h2>Scores</h2><ol class="ordre sc">${l.map(x=>`<li style="--c:var(--card);--o:var(--ink)"><span>${esc(x[0])}</span><b>${x[1]}</b></li>`).join('')}</ol><p class="s">1 point par innocent gagnant, 2 points par intrus gagnant.</p>
 <button class="y gros" id="start">Rejouer</button><button data-fin>Changer les réglages</button></div>`}
const suite=()=>vivants().filter(i=>!intrus(i)).length<2?gagne('imp'):phase('sorti');
function accuse(i){const m=M();m.out.push(i);m.der=i;m.rate='';montre=false;const k=vivants().filter(intrus).length,essai=intrus(i)&&(S.dc==='tous'||S.dc==='white'&&estW(i));
 if(intrus(i)&&!k)return essai?phase('chance'):gagne('civ');essai?phase('devine'):suite()}
// Garde l'écran allumé pendant la partie, si le téléphone le permet
let veille=null;const eveil=async()=>{try{if(M()&&!veille){veille=await navigator.wakeLock.request('screen');veille.onrelease=()=>veille=null}else if(!M()&&veille)await veille.release()}catch{veille=null}};
const chrono0=()=>{reste=0;fin=0};

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.closest('dialog'))return;const s=b.dataset,h=k=>k in s;
 const garde=()=>{const y=scrollY,o=$('#det')?.open;reglages();if($('#det'))$('#det').open=o;scrollTo(0,y)};
 if(b.id==='start'){chrono0();demarre()}
 else if(h('plus')){let k=S.j.length+1;while(S.j.includes('Joueur '+k))k++;S.j.push('Joueur '+k);save();garde()}
 else if(h('moins')){S.j.splice(+s.moins,1);save();garde()}
 else if(h('zero')){S.pts={};save();garde()}
 else if(h('set')){const[k,v]=s.set.split(':');S[k]=k==='lv'||k==='t'?+v:k==='cache'||k==='wp'?v==='1':v;save();garde()}
 else if(h('pas')){const[k,v]=s.pas.split(':');S[k]+=+v;borne();save();garde()}
 else if(h('conseil')){[S.ni,S.nw]=conseil(S.j.length);save();garde()}
 else if(h('tous')){S.th=themes().length>=Object.keys(CARTES).length?[]:[...Object.keys(CARTES),...S.mien.length?['*']:[]];save();garde()}
 else if(h('th')){S.th=S.th.includes(s.th)?S.th.filter(x=>x!==s.th):[...S.th,s.th];save();garde()}
 else if(h('del')){S.mien.splice(+s.del,1);save();garde()}
 else if(h('quit')&&!h('sur')){b.dataset.sur='';b.textContent='Quitter la partie ?';setTimeout(()=>{if(b.isConnected){delete b.dataset.sur;b.textContent='Quitter'}},2500)}
 else if(h('re')){M().re=+s.re;vu=montre=false;phase('revoir')}
 else if(h('passe')){M().rate='';suite()}
 else if(h('quit')||h('fin')){S.m=null;chrono0();save();go()}
 else if(h('carte')){montre=!montre;vu=true;M().ph==='chance'?chance():passe()}
 else if(h('suite')){vu=montre=false;chrono0();if(++M().i>=M().noms.length)phase('parle');else{save();go()}}
 else if(h('pause')){pause=!pause;b.textContent=pause?'Reprendre':'Pause'}
 else if(h('ph')){montre=vu=false;phase(s.ph)}
 else if(h('acc'))accuse(+s.acc);
 else if(h('egal')||h('tour')){M().tour++;const v=vivants();M().prem=v[rnd(v.length)];chrono0();phase('parle')}
 else if(h('dev')){montre=false;gagne(s.dev==='1'?'seul':'civ')}});
document.addEventListener('input',e=>{if(e.target.dataset.j){S.j[+e.target.dataset.j]=e.target.value;save()}});
document.addEventListener('focusin',e=>{if(e.target.dataset.j)e.target.select()});
document.addEventListener('submit',e=>{if(e.target.id==='dev'){e.preventDefault();const t=$('#rep').value.trim();if(!t)return;if(juste(t,M().c[0]))return gagne('seul');M().rate=t;return suite()}
 if(e.target.id!=='add')return;e.preventDefault();const a=$('#c1').value.trim(),c=$('#c2').value.trim();if(!a||!c||a.toLowerCase()===c.toLowerCase())return;S.mien.push([a,c]);if(!S.th.includes('*'))S.th.push('*');save();const y=scrollY;reglages();$('#det').open=true;scrollTo(0,y);$('#c1').focus()});
// Téléphone verrouillé ou appli quittée : la carte se cache
document.addEventListener('visibilitychange',()=>{if(document.hidden&&montre&&['passe','revoir'].includes(M()?.ph)){montre=false;passe()}if(!document.hidden)eveil()});
go();
}
