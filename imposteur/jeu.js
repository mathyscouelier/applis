// Jeu de l'imposteur : un seul téléphone passe de main en main.
{
const app=document.getElementById('app'),$=s=>app.querySelector(s),CLE='imposteur-1';
const rnd=n=>{const m=Math.floor(2**32/n)*n,t=new Uint32Array(1);do crypto.getRandomValues(t);while(t[0]>=m);return t[0]%n}; // tirage uniforme
const mix=a=>{a=[...a];for(let i=a.length;i>1;){const j=rnd(i--);[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const PAL=[['#d62f3a','#fff'],['#2459d6','#fff'],['#ffbe0b','#16181d'],['#0b7d7a','#fff'],['#7a35c9','#fff'],['#e8590c','#fff'],['#c0246f','#fff'],['#1f7a3d','#fff'],['#7fd1ff','#16181d'],['#5b4636','#fff'],['#ff9ec4','#16181d'],['#3d4657','#fff']];
let S={j:['Joueur 1','Joueur 2','Joueur 3','Joueur 4'],pts:{},v:'mot',n:1,ec:'proche',th:Object.keys(CARTES),mien:[],t:0,ch:true,vus:[],m:null};
try{Object.assign(S,JSON.parse(localStorage.getItem(CLE)||'{}'))}catch{}
const save=()=>{try{localStorage.setItem(CLE,JSON.stringify(S))}catch{}};
const maxi=()=>Math.max(1,Math.floor((S.j.length-1)/2)),noms=()=>S.j.map((n,i)=>n.trim()||'Joueur '+(i+1));
const paires=t=>t==='*'?S.mien:(CARTES[t]||'').split(';').filter(Boolean).map(p=>p.split('/'));
const themes=()=>S.th.filter(t=>paires(t).length);
let vu=false,montre=false,fin=0,reste=0,pause=false;

function tirage(){
 const tout=themes().flatMap(t=>paires(t).map(p=>({t,p,k:p.join('/')})));
 let l=tout.filter(x=>!S.vus.includes(x.k));if(!l.length){S.vus=S.vus.filter(k=>!tout.some(x=>x.k===k));l=tout}
 const x=l[rnd(l.length)];S.vus.push(x.k);let c=mix(x.p);
 if(S.ec==='loin'){const a=paires(x.t).filter(p=>p.join('/')!==x.k).flat();if(a.length)c=[c[0],a[rnd(a.length)]]}
 return{t:x.t,c}}
function demarre(){
 const n=S.j.length,o=mix([...Array(n).keys()]),{t,c}=tirage();S.j=noms();
 S.m={ph:'passe',i:0,noms:S.j,imp:o.slice(0,Math.min(S.n,maxi())),t,c,v:S.v,out:[],prem:rnd(n),tour:1};vu=montre=false;save();go()}
const M=()=>S.m,vivants=()=>M().noms.map((_,i)=>i).filter(i=>!M().out.includes(i)),estImp=i=>M().imp.includes(i);
const ordre=()=>{const n=M().noms.length;return[...Array(n).keys()].map(k=>(M().prem+k)%n).filter(i=>!M().out.includes(i))};

const DOS='<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M8 22c20-10 34-4 52 4 18-8 32-14 52-4 0 30-10 46-28 46-14 0-18-14-24-14s-10 14-24 14C18 68 8 52 8 22z" fill="currentColor"/><path d="M26 36c8-5 18-3 22 5-8 5-18 3-22-5zM94 36c-8-5-18-3-22 5 8 5 18 3 22-5z" fill="var(--trou)"/></svg>';
function go(){const f={passe,parle,vote,sorti,chance,fin:fini}[M()?.ph]||reglages;document.body.style.cssText='';f();scrollTo(0,0)}
const phase=p=>{M().ph=p;save();go()};
const peint=i=>{const[c,o]=PAL[i%PAL.length];document.body.style.cssText=`background:${c};color:${o};--trou:${c}`};

function reglages(){
 const P=(k,v,on,t)=>`<button class="pill" data-set="${k}:${v}" aria-pressed="${on}">${t}</button>`,n=S.j.length;S.n=Math.min(S.n,maxi());
 const sec=(t,p,b)=>`<section class="sec"><h2>${t}</h2>${p?`<p>${p}</p>`:''}${b}</section>`;
 const cumul=noms().map((x,i)=>[x,S.pts[x]||0,i]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
 app.innerHTML=`<a class="retour" href="../">Accueil</a><h1>Imposteur</h1><p class="s" style="font-size:17px">Tout le monde a la même carte, sauf l'imposteur. Trouvez-le.</p>
 ${sec('Joueurs',`${n} joueurs. Il en faut entre 3 et 12.`,`<div class="jo">${S.j.map((x,i)=>`<div><i style="background:${PAL[i%12][0]}"></i><input id="j${i}" data-j="${i}" value="${esc(x)}" maxlength="16" autocomplete="off" aria-label="Nom du joueur ${i+1}"><button data-moins="${i}" ${n<=3?'disabled':''} aria-label="Retirer ${esc(x)}">Retirer</button></div>`).join('')}</div>${n<12?'<button data-plus>Ajouter un joueur</button>':''}`)}
 ${cumul.length?sec('Scores','',`<p class="blk">${cumul.map(x=>`<span>${esc(x[0])} : ${x[1]}</span>`).join('')}</p><button data-zero>Remettre les scores à zéro</button>`):''}
 ${sec('Carte de l\'imposteur',S.v==='mot'?'Il reçoit une autre carte et ne sait pas qu\'il est l\'imposteur.':'Il reçoit une carte blanche. Il sait qu\'il est l\'imposteur et doit bluffer.',`<div class="row">${P('v','mot',S.v==='mot','Carte différente')}${P('v','vide',S.v==='vide','Carte blanche')}</div>`)}
 ${S.v==='mot'?sec('Écart entre les deux cartes',S.ec==='proche'?'Exemple : Crêpe et Gaufre. Plus dur à démasquer.':'Exemple : Crêpe et Ketchup. Plus facile à démasquer.',`<div class="row">${P('ec','proche',S.ec==='proche','Proches')}${P('ec','loin',S.ec==='loin','Éloignées')}</div>`):''}
 ${maxi()>1?sec('Nombre d\'imposteurs','',`<div class="row">${[1,2,3,4,5].filter(k=>k<=maxi()).map(k=>P('n',k,S.n===k,k)).join('')}</div>`):''}
 ${sec('Thèmes des cartes','Prends-en un, plusieurs, ou tout.',`<div class="row">${Object.keys(CARTES).map(t=>`<button class="pill" data-th="${esc(t)}" aria-pressed="${S.th.includes(t)}">${t}</button>`).join('')}${S.mien.length?`<button class="pill" data-th="*" aria-pressed="${S.th.includes('*')}">Mes cartes (${S.mien.length})</button>`:''}</div>
 <details id="det"><summary>Ajouter mes propres cartes</summary><form id="add"><input id="c1" maxlength="30" placeholder="Carte 1" aria-label="Carte 1" autocomplete="off"><input id="c2" maxlength="30" placeholder="Carte 2, proche" aria-label="Carte 2" autocomplete="off"><button class="y">Ajouter</button></form><p class="blk">${S.mien.map((p,i)=>`<button class="it" data-del="${i}" aria-label="Supprimer ${esc(p.join(' et '))}">${esc(p.join(' / '))} ×</button>`).join('')}</p></details>`)}
 ${sec('Chrono du débat','',`<div class="row">${[[0,'Sans chrono'],[60,'1 min'],[120,'2 min'],[180,'3 min'],[300,'5 min']].map(([k,t])=>P('t',k,S.t===k,t)).join('')}</div>`)}
 ${sec('Dernière chance','L\'imposteur démasqué gagne s\'il devine la carte des autres.',`<div class="row">${P('ch',1,S.ch,'Oui')}${P('ch',0,!S.ch,'Non')}</div>`)}
 <p style="margin:22px 0"><button data-sauve>Sauvegarder ou récupérer mes données</button></p>
 <div class="foot"><p>${n} joueurs, ${S.n} imposteur${S.n>1?'s':''}</p><button class="y" id="start" ${themes().length?'':'disabled'}>Jouer</button></div>`}

function passe(){const i=M().i,imp=estImp(i),blanc=imp&&M().v==='vide',mot=M().c[imp&&M().v==='mot'?1:0];peint(i);
 app.innerHTML=`<div id="play" class="plein"><div class="hd"><button data-quit>Quitter</button><span>${i+1} sur ${M().noms.length}</span></div>
 <div class="milieu"><p>${montre?'Retiens ta carte, puis cache-la':vu?'Carte cachée':'Passe le téléphone à'}</p><h1>${esc(M().noms[i])}</h1>
 <button class="carte ${montre?'face':''}" data-carte aria-label="${montre?'Cacher la carte':'Voir ma carte'}">${montre?(blanc?'<b>Carte blanche</b><small>Tu es l\'imposteur. Bluffe !</small>':`<b>${esc(mot)}</b>`):DOS+`<small>${vu?'Touche pour revoir':'Touche pour voir ta carte'}</small>`}</button></div>
 <button class="gros" data-suite ${vu&&!montre?'':'disabled'}>${i+1<M().noms.length?'Joueur suivant':'Commencer le débat'}</button></div>`}
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function parle(){if(S.t&&!reste&&!fin){reste=S.t;pause=false}
 const o=ordre();app.innerHTML=`<div id="play"><div class="hd"><button data-quit>Quitter</button><span>Tour ${M().tour}</span></div>
 <h1>${esc(M().noms[o[0]])} commence</h1><p>Chacun dit un mot sur sa carte, sans la nommer. Restez vagues : l'imposteur vous écoute.</p>
 ${S.t?`<div class="chrono"><b id="tps">${mmss(reste)}</b><button data-pause>${pause?'Reprendre':'Pause'}</button></div>`:''}
 <ol class="ordre">${o.map(i=>`<li style="--c:${PAL[i%12][0]};--o:${PAL[i%12][1]}">${esc(M().noms[i])}</li>`).join('')}</ol>
 <button class="y gros" data-ph="vote">Passer au vote</button></div>`}
setInterval(()=>{if(M()?.ph!=='parle'||!S.t||pause||!reste||document.hidden)return;reste--;const t=$('#tps');if(t)t.textContent=reste?mmss(reste):'Votez !';if(!reste){fin=1;navigator.vibrate?.(400)}},1000);
function vote(){app.innerHTML=`<div id="play"><div class="hd"><button data-ph="parle">Retour au débat</button><span>Tour ${M().tour}</span></div><h1>Qui est l'imposteur&nbsp;?</h1><p>À trois, montrez tous quelqu'un du doigt. Touchez ensuite le joueur le plus désigné.</p>
 <div class="qui">${vivants().map(i=>`<button data-acc="${i}" style="background:${PAL[i%12][0]};color:${PAL[i%12][1]}">${esc(M().noms[i])}</button>`).join('')}</div><button data-egal>Égalité, on refait un tour</button></div>`}
function sorti(){const i=M().der,imp=estImp(i),r=vivants().filter(estImp).length;app.innerHTML=`<div id="play" class="plein"><div></div><div class="milieu"><p>${esc(M().noms[i])}</p><h1>${imp?'était un imposteur':'était innocent'}</h1><p>${imp?`Il en reste ${r}.`:'L\'imposteur est toujours là.'}</p></div><button class="y gros" data-tour>Tour suivant</button></div>`}
function chance(){app.innerHTML=`<div id="play" class="plein"><div></div><div class="milieu"><p>Imposteur démasqué</p><h1>${esc(M().noms[M().der])}</h1><p>Dernière chance : dis à voix haute la carte des autres.</p><button class="carte ${montre?'face':''}" data-carte>${montre?`<b>${esc(M().c[0])}</b>`:DOS+'<small>Touche après sa réponse</small>'}</button></div><div class="row"><button class="grow gros" data-dev="0" ${montre?'':'disabled'}>Il s'est trompé</button><button class="y grow gros" data-dev="1" ${montre?'':'disabled'}>Il a trouvé</button></div></div>`}
function gagne(imp){M().g=imp?'imp':'civ';M().noms.forEach((x,i)=>{if(estImp(i)===imp)S.pts[x]=(S.pts[x]||0)+(imp?2:1)});phase('fin')}
function fini(){const m=M(),n=m.imp.length>1,l=m.noms.map(x=>[x,S.pts[x]||0]).sort((a,b)=>b[1]-a[1]);
 app.innerHTML=`<div id="play"><h1>${m.g==='imp'?(n?'Les imposteurs gagnent':'L\'imposteur gagne'):'Les innocents gagnent'}</h1><p>${n?'Les imposteurs étaient':'L\'imposteur était'} <b>${m.imp.map(i=>esc(m.noms[i])).join(', ')}</b>.</p>
 <div class="deux"><div class="carte face"><small>Carte des innocents</small><b>${esc(m.c[0])}</b></div><div class="carte face imp"><small>Carte de l'imposteur</small><b>${m.v==='vide'?'Blanche':esc(m.c[1])}</b></div></div>
 <h2>Scores</h2><ol class="ordre sc">${l.map(x=>`<li style="--c:var(--card);--o:var(--ink)"><span>${esc(x[0])}</span><b>${x[1]}</b></li>`).join('')}</ol><p class="s">1 point par innocent gagnant, 2 points par imposteur gagnant.</p>
 <button class="y gros" id="start">Rejouer</button><button data-quit>Changer les réglages</button></div>`}
function accuse(i){const m=M();m.out.push(i);m.der=i;montre=false;const v=vivants(),k=v.filter(estImp).length;
 if(estImp(i)&&!k)return S.ch?phase('chance'):gagne(false);if(k>=v.length-k)return gagne(true);phase('sorti')}
const chrono0=()=>{reste=0;fin=0};

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.closest('dialog'))return;const s=b.dataset,h=k=>k in s;
 const garde=()=>{const y=scrollY,o=$('#det')?.open;reglages();if($('#det'))$('#det').open=o;scrollTo(0,y)};
 if(b.id==='start'){chrono0();demarre()}
 else if(h('plus')){let k=S.j.length+1;while(S.j.includes('Joueur '+k))k++;S.j.push('Joueur '+k);save();garde()}
 else if(h('moins')){S.j.splice(+s.moins,1);save();garde()}
 else if(h('zero')){S.pts={};save();garde()}
 else if(h('set')){const[k,v]=s.set.split(':');S[k]=k==='n'||k==='t'?+v:k==='ch'?v==='1':v;save();garde()}
 else if(h('th')){S.th=S.th.includes(s.th)?S.th.filter(x=>x!==s.th):[...S.th,s.th];save();garde()}
 else if(h('del')){S.mien.splice(+s.del,1);save();garde()}
 else if(h('quit')){S.m=null;chrono0();save();go()}
 else if(h('carte')){montre=!montre;vu=true;M().ph==='passe'?passe():chance()}
 else if(h('suite')){vu=montre=false;chrono0();if(++M().i>=M().noms.length)phase('parle');else{save();go()}}
 else if(h('pause')){pause=!pause;b.textContent=pause?'Reprendre':'Pause'}
 else if(h('ph'))phase(s.ph);
 else if(h('acc'))accuse(+s.acc);
 else if(h('egal')||h('tour')){M().tour++;const v=vivants();M().prem=v[rnd(v.length)];chrono0();phase('parle')}
 else if(h('dev')){montre=false;gagne(s.dev==='1')}});
document.addEventListener('input',e=>{if(e.target.dataset.j){S.j[+e.target.dataset.j]=e.target.value;save()}});
document.addEventListener('focusin',e=>{if(e.target.dataset.j)e.target.select()});
document.addEventListener('submit',e=>{if(e.target.id!=='add')return;e.preventDefault();const a=$('#c1').value.trim(),c=$('#c2').value.trim();if(!a||!c||a.toLowerCase()===c.toLowerCase())return;S.mien.push([a,c]);if(!S.th.includes('*'))S.th.push('*');save();const y=scrollY;reglages();$('#det').open=true;scrollTo(0,y);$('#c1').focus()});
// Téléphone verrouillé ou appli quittée : la carte se cache
document.addEventListener('visibilitychange',()=>{if(document.hidden&&montre&&M()?.ph==='passe'){montre=false;passe()}});
go();
}
