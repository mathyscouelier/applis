// Moteur commun. Chaque jeu fournit window.JEU : items, champs, affichage et carte (voir jeu.js).
{
const G=window.JEU,D=G.items,by=Object.fromEntries(D.map(d=>[d.id,d])),F=G.champs,GR=[...new Set(D.map(d=>d.r))].sort((a,b)=>(a==='Outre-mer')-(b==='Outre-mer')||a.localeCompare(b,'fr')),app=document.getElementById('app');
let graine=null; // rempli seulement pendant la préparation du défi du jour, identique pour tous
const $=s=>app.querySelector(s),$$=s=>[...app.querySelectorAll(s)],rnd=n=>{if(graine)return Math.floor(graine()*n);const m=Math.floor(2**32/n)*n,t=new Uint32Array(1);do crypto.getRandomValues(t);while(t[0]>=m);return t[0]%n}; // tirage uniforme
const mix=a=>{a=[...a];for(let i=a.length;i>1;){const j=rnd(i--);[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const norm=s=>s.replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\bst\b/g,'saint').replace(/\bste\b/g,'sainte').replace(/^(les?|la|l|iles?|republique (du|de la|de)) /,'').replace(/^(la|l) /,'');
const texte=k=>Object.keys(F).filter(x=>x!=='loc'&&x!==G.groupe&&!F[x].img);

// ---- Les six jeux ----
const ic=s=>`<svg viewBox="0 0 78 62" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${s}</svg>`;
const MODES={
fiches:{t:'Apprendre',s:'Des fiches à retourner, sans pression',c:'#0b7d7a',i:ic('<rect x="22" y="4" width="40" height="50" rx="6" transform="rotate(9 42 29)"/><rect x="10" y="8" width="40" height="50" rx="6" fill="currentColor"/>')},
quiz:{t:'Quiz',s:'Une question, une bonne réponse',c:'#d62f3a',i:ic('<rect x="4" y="4" width="70" height="14" rx="5"/><rect x="4" y="24" width="70" height="14" rx="5" fill="currentColor"/><rect x="4" y="44" width="70" height="14" rx="5"/>')},
loc:{t:'Localiser',s:G.txt.loc,c:'#2459d6',i:ic('<circle cx="38" cy="32" r="27"/><path d="M11 32h54M38 5c-15 16-15 38 0 54M38 5c15 16 15 38 0 54" stroke-width="2.5"/><path d="M57 40c-8-9-12-14-12-20a12 12 0 0 1 24 0c0 6-4 11-12 20z" fill="currentColor"/>')},
paires:{t:'Relier',s:G.txt.paires,c:'#ffbe0b',on:'#16181d',i:ic('<rect x="3" y="6" width="22" height="18" rx="4" fill="currentColor"/><rect x="3" y="38" width="22" height="18" rx="4"/><rect x="53" y="6" width="22" height="18" rx="4"/><rect x="53" y="38" width="22" height="18" rx="4" fill="currentColor"/><path d="M27 16l24 30"/>')},
vf:{t:'Vrai ou faux',s:'Réponds vite, sans te faire piéger',c:'#c0246f',i:ic('<path d="M5 32l11 12L34 16" stroke-width="7"/><path d="M48 18l24 26M72 18L48 44" stroke-width="7"/>')},
cite:{t:'Tous les citer',s:'Tape tout ce que tu connais de tête',c:'#7a35c9',i:ic('<path d="M6 12h30M6 30h44M6 48h20" stroke-width="7"/><path d="M42 38v20M37 38h10M37 58h10"/>')},
// Les deux parties spéciales de l'accueil, sans réglages
subite:{x:1,t:'Mort subite',c:'#d62f3a'},defi:{x:1,t:'Défi du jour',c:'#c2410c'},duel:{x:1,t:'Duel',c:'#7a35c9'}};
const NIV={quiz:['3 réponses tirées au hasard','6 réponses tirées au hasard','Tu écris la réponse, petites fautes acceptées'],loc:G.txt.locNiv,paires:['4 paires par manche','6 paires par manche','8 paires par manche'],vf:['Pièges tirés au hasard partout','Pièges tirés au hasard dans la même zone','Pièges tirés au hasard parmi les plus proches'],cite:['Un indice sur chaque nom manquant','Seulement le nombre qui manque par zone','Aucun repère, et Entrée obligatoire']};
const infos=m=>Object.keys(F).filter(k=>m==='loc'?k!=='loc'&&k!==G.groupe:m==='fiches'?k!==G.groupe:m==='paires'?k!=='loc':m==='cite'?texte().includes(k)&&k!=='num':true);
const base=m=>({lv:0,info:MODES[m].x?Object.keys(F):m==='cite'?['nom']:m==='loc'?['nom']:m==='fiches'?['nom']:G.defaut,t:'0',len:m==='paires'?20:10,vies:0,re:true,suite:true});
const TEMPS=[['0','Sans chrono'],['q5','5 s par question'],['q10','10 s par question'],['q20','20 s par question'],['g60','1 min en tout'],['g180','3 min en tout'],['g600','10 min en tout']];

// ---- Barème : points par bonne réponse, selon le niveau (facile, moyen, difficile). Une info est acquise à 3 points ----
const GAIN={quiz:[.5,1,1.5],loc:[.5,1,1.5],paires:[.5,1,1.5],vf:[.5,1,1.5],cite:[2,2.5,3]},ACQUIS=3,PLAFOND=2.5;
// Le dernier demi-point se gagne seulement de tête : réponse écrite, carte en Difficile, ou Tous les citer
const preuve=(m,lv)=>m==='cite'||lv===2&&(m==='quiz'||m==='loc');
// Vrai ou faux et Relier ne se cumulent pas : ensemble, ils apportent à une info le gain du meilleur niveau réussi, une seule fois
const unique=m=>m==='vf'||m==='paires';
const fr=n=>String(n).replace('.',','),lab=k=>k==='nom'?'Nom':F[k].nom;

// ---- Mémoire de ce navigateur ----
const neuf=()=>({duels:{},xp:null,son:true,jour:{d:0,n:0},flamme:{n:0,d:0,j:0,max:0},defi:{d:0,r:[]},sc:{},pt:{},out:[],auto:false,cfg:{},best:{},vue:'tout'});
let S=neuf();
try{const o=JSON.parse(localStorage.getItem(G.cle)||'null');if(o)Object.assign(S,G.reprise?G.reprise(o):o)}catch{}
const save=()=>{try{localStorage.setItem(G.cle,JSON.stringify(S))}catch{}};
const cfg=m=>S.cfg[m]=Object.assign(base(m),S.cfg[m]);
const inn=d=>!S.out.includes(d.id),sc=(d,k)=>(S.sc[d.id]||{})[k]||0;
const siens=d=>Object.keys(F).filter(k=>val(d,k)),total=d=>siens(d).reduce((t,k)=>t+sc(d,k),0),entier=d=>siens(d).every(k=>sc(d,k)>=ACQUIS);

// ---- Rangs, flamme et sons ----
const RANGS=[['Hameau',0],['Village',200],['Mairie',600],['Canton',1500],['Sous-préfecture',3000],['Préfecture',6000],['Conseil régional',12000],['Ministère',22000],['Matignon',40000],['Élysée',70000]],BUT=10;
const rang=x=>RANGS.findLastIndex(r=>x>=r[1]);
const jourNo=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5};
const auj=()=>S.jour.d===jourNo()?S.jour.n:0;
const flamme=()=>{const f=S.flamme;return f.n&&jourNo()-f.d-1<=f.j?f.n:0}; // un joker couvre un jour manqué
function bonJour(){const j=jourNo(),f=S.flamme;if(S.jour.d!==j)S.jour={d:j,n:0};
 if(++S.jour.n!==BUT||f.d===j)return;
 const n=flamme();f.j=n?f.j-Math.max(0,j-f.d-1):0;f.n=n+1;f.d=j;f.max=Math.max(f.max,f.n);if(f.n%7===0)f.j=Math.min(2,f.j+1);
 Q.ev.push(['Flamme',f.n>1?f.n+' jours de suite':'Premier jour'])}
// Sur iPhone : « playback » fait sortir le son même en mode silencieux, et le moteur audio doit démarrer pendant un toucher
let ac=null;
const reveil=()=>{if(!S.son)return null;try{if(!ac){if(navigator.audioSession)navigator.audioSession.type='playback';ac=new(window.AudioContext||window.webkitAudioContext)()}if(ac.state!=='running')ac.resume().catch(()=>{});return ac}catch{return null}};
const dort=()=>{const x=ac;ac=null;if(x)x.close().catch(()=>{})}; // iOS laisse parfois un moteur muet au retour dans l'appli : on repart à neuf
for(const e of['touchend','click','keydown'])document.addEventListener(e,reveil,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)dort()});
let table=null;
const son=(nom,x)=>{const c=reveil();if(!c)return;if(table?.c!==c)table={c,s:window.SONS(c)};const joue=()=>table.s[nom](x);if(c.state==='running')joue();else c.resume().then(joue).catch(()=>{})};
const fete=()=>{son('fete');if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const b=document.createElement('div');b.className='conf';b.innerHTML=Array.from({length:46},(_,i)=>`<i style="left:${Math.random()*100}%;background:${['#d62f3a','#2459d6','#ffbe0b','#1fa35b','#7a35c9'][i%5]};animation-delay:${Math.random()*.5}s"></i>`).join('');document.body.append(b);setTimeout(()=>b.remove(),3200)};
const boum=()=>{const b=document.createElement('div');b.className='boum';document.body.append(b);setTimeout(()=>{app.classList.add('choc');setTimeout(()=>app.classList.remove('choc'),500)},160);setTimeout(()=>b.remove(),900)};
// XP : 10 fois les points du niveau, multipliés par la série en cours et par la question en or
const combo=()=>Q.m==='cite'?1:Q.serie>=10?3:Q.serie>=5?2:1;
function reussi(or){const a=rang(S.xp),n=GAIN[Q.m][Q.c.lv]*10*combo()*(or?5:1);S.xp+=n;Q.xp+=n;if(rang(S.xp)>a)Q.ev.push(['Nouveau rang',RANGS[rang(S.xp)][0]]);bonJour();return n}
const barreXP=()=>{const i=rang(S.xp),n=RANGS[i+1];return `<div class="xp"><b>${RANGS[i][0]}</b><span>${n?`${n[0]} dans ${n[1]-S.xp} XP`:S.xp+' XP'}</span><div class="bar"><i style="width:${n?(S.xp-RANGS[i][1])/(n[1]-RANGS[i][1])*100:100}%"></i></div></div>`};

// ---- Quelles questions sont possibles ----
function paires(m){let i=cfg(m).info.filter(k=>infos(m).includes(k));if(!i.length)i=['nom'];
 if(m==='cite')return[[i[0],i[0]]];if(m==='loc')return i.map(k=>[k,'loc']);if(m==='fiches')return i.map(k=>[k,'tout']);
 if(i.length<2)i=[i[0],i[0]==='nom'?G.defaut.find(k=>k!=='nom'):'nom'];
 const r=[];for(const a of i)for(const b of i)if(a!==b&&a!==G.groupe&&b!=='loc'&&(m!=='paires'||b===G.groupe||i.indexOf(a)<i.indexOf(b)))r.push([a,b]);
 return r}
const cle=(a,b)=>b==='loc'?'loc':b==='nom'?a:b;
const val=(d,k)=>k==='loc'?d.loc!==false:d[k];
const pour=(d,ps)=>ps.filter(([a,b])=>val(d,a)&&(b==='tout'||val(d,b))&&(a==='loc'||b==='loc'||a===b||d[a]!==d[b]));
const su=(d,ps)=>ps[0][1]!=='tout'&&ps[0][0]!==ps[0][1]&&ps.every(([a,b])=>sc(d,cle(a,b))>=ACQUIS);
const pool=m=>{const ps=paires(m);return D.filter(d=>{const p=pour(d,ps);return inn(d)&&p.length&&!(S.auto&&su(d,p))})};
const jum=(a,b)=>(G.jumeaux||[]).some(j=>j.includes(a.id)&&j.includes(b.id));
// Fausses réponses tirées au hasard parmi les éléments en jeu, puis parmi les autres s'il en manque.
// zone : 3 = tous les départements, même retirés (parties spéciales)
// zone : 1 = même zone d'abord, 2 = les plus proches d'abord (Vrai ou faux, niveaux Moyen et Difficile)
function leurres(d,w,n,g,zone){
 const vu=new Set([d[w]]),c=D.filter(x=>x!==d&&val(x,w)&&x[w]!==d[w]&&!(jum(x,d)&&(w==='drap'||g==='drap')));
 let avant=zone===3?[]:c.filter(inn);if(zone===1)avant=c.filter(x=>x.r===d.r);if(zone===2)avant=[...c].sort((a,b)=>G.proche(d,a,w)-G.proche(d,b,w)).slice(0,6);
 const r=[];for(const x of[...mix(avant),...mix(c)]){if(r.length>=n)break;if(!vu.has(x[w])){vu.add(x[w]);r.push(x.id)}}return r}
// Vrai ou faux : pile ou face à chaque question, même quand elle revient
const pile=(q,lv)=>{const d=by[q.id];q.x=rnd(2)?d.id:leurres(d,q.b,1,q.a,lv)[0]||d.id;q.v=q.x===d.id;return q};
// Une question ratée revient à une place tirée au hasard dans la suite
const remet=q=>{const n=Q.list.length,a=Math.min(Q.i+2,n);Q.list.splice(a+rnd(n-a+1),0,q)};

// ---- Écrans ----
let view='home',mode='quiz',Q=null,carte=null,vite=0,fineOpen=false;
const skin=m=>{const s=document.documentElement.style;s.setProperty('--acc',m?MODES[m].c:'#2459d6');s.setProperty('--on',m&&MODES[m].on||'#fff')};
const unmap=()=>{carte?.fin?.();carte=null};
function go(v){view=v;clearTimeout(vite);unmap();skin(v==='home'?null:v==='amis'?'duel':mode);({home,setup,play,end,amis:()=>EL?.vue()})[v]();scrollTo(0,0)}
const niv=(d,k)=>{if(k==='tout')return entier(d)?'c':total(d)?'b':'a';const n=sc(d,k);return n>=ACQUIS?'c':n?'b':'a'};
const bilan=d=>`<div class="bilan">${siens(d).map(k=>`<span class="${niv(d,k)}">${lab(k)}<b>${niv(d,k)==='c'?'Acquis':fr(sc(d,k))+' sur 3'}</b></span>`).join('')}</div>${entier(d)?'<b class="fait">Département acquis</b>':''}`;
const grille=()=>S.defi.r.map(x=>x?'🟩':'🟥').join('');
function hub(){const f=flamme(),n=Math.min(BUT,auj()),fait=S.defi.d===jourNo()?S.defi.r.length:0,rec=S.best.subite||0;
 return `<section class="hub">${barreXP()}
 <div class="flam ${n>=BUT?'on':''}"><svg viewBox="0 0 24 28" width="30" height="35" aria-hidden="true"><path d="M12 1c1 5 8 8 8 16a8 8 0 0 1-16 0c0-4 2-6 3-9 1 2 2 3 3 3 1-3 0-6 2-10z" fill="currentColor"/></svg><div><b>${f?f+(f>1?' jours':' jour')+' de suite':'Allume ta flamme'}</b><small>${n>=BUT?'C\'est bon pour aujourd\'hui. Reviens demain.':`${n} sur ${BUT} bonnes réponses aujourd'hui`}${S.flamme.j&&f?`. ${S.flamme.j} joker${S.flamme.j>1?'s':''}`:''}</small><div class="bar"><i style="width:${n/BUT*100}%"></i></div></div></div>
 <button class="go" data-subite><b>Mort subite</b><span>Une erreur et c'est fini. De plus en plus dur.</span><em>${rec?'Record : '+rec:'Jouer'}</em></button>
 ${EL?EL.carte():''}
 ${fait>=10?`<div class="defi"><b>Défi du jour : ${S.defi.r.filter(Boolean).length} sur 10</b><span class="gr">${grille()}</span><button data-part>Partager mon score</button></div>`:`<button class="defi" data-defi><b>Défi du jour</b><span>${fait?`Reprendre à la question ${fait+1}`:'10 questions, les mêmes pour tout le monde. Un seul essai.'}</span></button>`}</section>`}
function home(){
 app.innerHTML=`${window.ACCUEIL?`<a class="retour" href="${window.ACCUEIL}">Accueil</a>`:''}<h1>${G.titre}</h1><p class="s" style="font-size:17px">${G.sous}</p>${hub()}<h2>S'entraîner</h2><div class="tiles">${Object.entries(MODES).filter(([,m])=>!m.x).map(([k,m])=>`<button class="tile" data-mode="${k}" style="--acc:${m.c};--on:${m.on||'#fff'}">${m.i}<span><b>${m.t}</b>${m.s}</span></button>`).join('')}</div>
 <section class="prog"><h2>Tes progrès</h2><div class="row" id="vues"></div><div class="mapbox" id="mp"></div><div style="display:grid;gap:14px"><p class="leg" id="leg"></p><div class="show" id="cd"><p class="s">${G.txt.touche}</p></div></div>
 <div class="full"><h2>Régions</h2><p class="s">Une région est acquise quand tous ses départements le sont.</p><div class="regs">${GR.map(r=>{const l=D.filter(d=>d.r===r),n=l.filter(entier).length,p=l.reduce((t,d)=>t+total(d),0)/l.reduce((t,d)=>t+siens(d).length*ACQUIS,0);return `<div class="${n===l.length?'c':''}"><b>${r}</b><span>${n===l.length?'Acquise':n+' sur '+l.length}</span><div class="bar"><i style="width:${p*100}%"></i></div></div>`}).join('')}</div>
 <details><summary>Comment gagner des points</summary><p class="s">Chaque info d'un département est acquise à 3 points.</p><table><tr><th></th><th>Facile</th><th>Moyen</th><th>Difficile</th></tr>${['vf','paires','quiz','loc','cite'].map(m=>`<tr><th>${MODES[m].t}</th>${GAIN[m].map(n=>`<td>+${fr(n)}</td>`).join('')}</tr>`).join('')}</table><p class="s">Vrai ou faux et Relier ne se cumulent pas : pour chaque info, seul ton meilleur niveau compte, une fois. Une erreur enlève 1 point. Dans Tous les citer, un oubli n'enlève rien. Le dernier demi-point se gagne seulement en Difficile dans Quiz ou Localiser, ou dans Tous les citer.</p></details></div></section><p style="margin-top:30px"><button data-son>Son : ${S.son?'oui':'non'}</button></p>${window.ACCUEIL?'<p style="margin-top:10px"><button data-sauve>Sauvegarder ou récupérer mes données</button></p>':''}`;
 let sel=null;carte=G.carte($('#mp'),{cls:d=>d.id===sel?'h':niv(d,S.vue),pick:id=>{if(!id)return;sel=id;carte.paint();$('#cd').innerHTML=G.fiche(by[id])+bilan(by[id])+`<button data-tog="${id}">${inn(by[id])?'Je connais, retirer des jeux':'Remettre dans les jeux'}</button>`}});vues()}
function vues(){const n={a:0,b:0,c:0};D.forEach(d=>n[niv(d,S.vue)]++);
 $('#vues').innerHTML=['tout',...Object.keys(F)].map(k=>`<button class="pill" data-vue="${k}" aria-pressed="${S.vue===k}">${k==='tout'?'Tout':lab(k)}</button>`).join('');
 $('#leg').innerHTML=[['a','--land','À apprendre'],['b','--b','En cours'],['c','--ok','Acquis']].map(([k,c,t])=>`<span style="--c:var(${c})">${t} ${n[k]}</span>`).join('');carte.paint()}
const pill=(a,k,v,on,t)=>`<button class="pill" data-${a}="${k}${v===''?'':':'+v}" aria-pressed="${on}">${t}</button>`;
function setup(){
 app.innerHTML=`<div class="top"><button data-go="home">Retour</button><h1>${MODES[mode].t}</h1></div><div id="opt"></div>
 <section class="sec"><h2>${G.txt.zone}</h2><p>Touche une zone pour la retirer ou la remettre.</p><div class="row" id="zones"></div><details id="det" ${fineOpen?'open':''}><summary>Choisir un par un</summary><input id="find" type="search" placeholder="${G.txt.cherche}" aria-label="Chercher"><div id="fine"></div></details></section>
 <div class="foot"><p id="nb"></p><button class="y" id="start">Jouer</button></div>`;
 $('#det').addEventListener('toggle',e=>{fineOpen=e.target.open;fine()});$('#find').addEventListener('input',fine);opts();zones()}
function opts(){
 const m=mode,c=cfg(m),ps=paires(m),un=m==='cite';
 const sec=(t,p,b)=>`<section class="sec"><h2>${t}</h2>${p?`<p>${p}</p>`:''}${b}</section>`;
 const ex=m==='fiches'?'Recto : '+ps.map(p=>F[p[0]].nom.toLowerCase()).join(', ')+'. Verso : tout.':un?'':ps.length>3?'Le jeu mélange toutes les questions possibles.':'Questions : '+ps.map(([a,b])=>`${F[a].nom.toLowerCase()} → ${F[b].nom.toLowerCase()}`).join(', ')+'.';
 $('#opt').innerHTML=(NIV[m]?sec('Niveau',NIV[m][c.lv]+`. Bonne réponse : +${fr(GAIN[m][c.lv])} point${GAIN[m][c.lv]>=2?'s':''}${unique(m)?', une seule fois par info':''}.`,`<div class="three">${['Facile','Moyen','Difficile'].map((t,i)=>pill('set','lv',i,c.lv===i,t)).join('')}</div>`):'')
 +sec(un?'Que veux-tu citer ?':m==='fiches'?'Ce qui est affiché au recto':'Sur quoi veux-tu jouer ?',un?'':(m==='fiches'?'':'Prends une info, plusieurs, ou tout. ')+ex,`<div class="row">${infos(m).map(k=>pill('info',k,'',c.info.includes(k),F[k].nom)).join('')}${un||infos(m).length<3?'':'<button data-info="*">Tout</button>'}</div>`)
 +(m==='fiches'?'':sec('Chrono','',`<div class="row">${TEMPS.filter(t=>!un||t[0][0]!=='q').map(([k,t])=>pill('set','t',k,c.t===k,t)).join('')}</div>`))
 +(un?'':sec(m==='paires'?'Nombre de paires':m==='fiches'?'Nombre de fiches':'Nombre de questions','',`<div class="row">${[10,20,50,0].map(n=>pill('set','len',n,c.len===n,n||'Tout')).join('')}</div>`))
 +(m==='fiches'?'':sec('Erreurs permises','',`<div class="row">${[[0,'Sans limite'],[5,'5'],[3,'3'],[1,'Une seule et c\'est fini']].map(([n,t])=>pill('set','vies',n,c.vies===n,t)).join('')}</div>`))
 +(m==='fiches'?'':sec('Options','',`<div class="row"><button class="pill" data-auto aria-pressed="${S.auto}">Retirer ce que je sais déjà</button>${['quiz','loc','vf'].includes(m)?pill('set','re',c.re?0:1,c.re,'Reposer mes erreurs')+pill('set','suite',c.suite?0:1,c.suite,'Enchaîner si c\'est juste'):''}</div>`))}
function zones(){
 $('#zones').innerHTML=`<button data-all="1">Tout mettre</button><button data-all="0">Tout retirer</button>`+GR.map(r=>{const l=D.filter(d=>d.r===r),n=l.filter(inn).length;return `<button class="pill" data-zone="${esc(r)}" aria-pressed="${n===l.length?true:n?'mixed':false}">${r}${n&&n<l.length?` ${n}/${l.length}`:''}</button>`}).join('');
 fine();nb()}
function nb(){const n=pool(mode).length,min=mode==='paires'?2:1;$('#nb').textContent=n>=min?`${n} ${n>1?G.uns||G.un+'s':G.un} en jeu`:S.auto&&D.some(inn)?'Tu sais déjà tout ici. Remets des zones.':'Rien en jeu. Remets une zone.';$('#start').disabled=n<min}
function fine(){if(!fineOpen){$('#fine').innerHTML='';return}const f=norm($('#find').value);
 $('#fine').innerHTML=GR.map(r=>{const l=D.filter(d=>d.r===r&&(!f||norm(G.cherche(d)).includes(f)));return l.length?`<h3>${r}</h3><div class="row" style="gap:6px">${l.map(d=>`<button class="it" data-it="${d.id}" aria-pressed="${inn(d)}">${G.puce(d)}</button>`).join('')}</div>`:''}).join('')||'<p>Rien trouvé.</p>'}
const toggle=id=>{S.out=S.out.includes(id)?S.out.filter(x=>x!==id):[...S.out,id];save()};

// ---- Partie ----
function start(ids){
 const m=mode,c={...cfg(m)},ps=paires(m),p=ids?ids.map(i=>by[i]):pool(m);if(!p.length)return;
 Q={ev:[],xp:0,m,c,i:0,good:0,tot:0,miss:[],serie:0,top:0,vies:c.vies,ms:0,left:c.t[0]==='g'?+c.t.slice(1)*1000:0,done:false,sel:null,list:[]};
 let l=mix(p);const n=ids?0:c.len;
 if(n&&m!=='paires')while(l.length<n)l=l.concat(mix(p));if(n)l=l.slice(0,n);
 if(m==='cite'){Q.ids=p.map(d=>d.id);Q.k=ps[0][0];Q.found=[];Q.list=[{}]}
 else if(m==='paires'){const k=[4,6,8][c.lv];let r=[...l];
  while(r.length>1){const ok=mix(ps).find(([a,b])=>r.filter(d=>pour(d,[[a,b]]).length).length>1);if(!ok)break;const[a,b]=ok,t=[];
   for(const d of r)if(t.length<k&&pour(d,[[a,b]]).length&&!t.some(x=>x[a]===d[a]||x[b]===d[b]||jum(x,d)))t.push(d);
   r=r.filter(d=>!t.includes(d));if(t.length<2)break;const i=t.map(d=>d.id);Q.list.push({a,b,L:mix(i),R:mix(i),ok:[],bad:[]})}if(!Q.list.length){Q=null;return}}
 else Q.list=l.map(d=>{const[a,b]=mix(pour(d,ps))[0],q={id:d.id,a,b};return m==='vf'?pile(q,c.lv):q});
 go('play')}
// Parties spéciales : tous les départements, réponses à choix, sans réglages
const tire=l=>{const ps=paires('subite');return l.map(d=>{const[a,b]=mix(pour(d,ps))[0];return{id:d.id,a,b}})};
const dix=()=>{const l=tire(mix(D).slice(0,10));for(const q of l)q.op=mix([q.id,...leurres(by[q.id],q.b,5,q.a,3)]);return l};
function speciale(x,du){mode=x;const c={lv:x==='subite'?0:1,t:'q20',vies:x==='subite'?1:0,re:false,suite:true,len:0};
 Q={x,ev:[],xp:0,m:'quiz',c,i:0,good:0,tot:0,miss:[],serie:0,top:0,vies:c.vies,ms:0,left:0,done:false,sel:null,list:[]};
 if(x==='defi'){const j=jourNo();if(S.defi.d!==j){S.defi={d:j,r:[]};save()}
  let g=j*2654435761>>>0;graine=()=>{g=g+0x6D2B79F5|0;let t=Math.imul(g^g>>>15,1|g);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/2**32};
  try{Q.list=dix()}finally{graine=null}
  Q.jour=j;Q.i=Q.tot=S.defi.r.length;Q.good=S.defi.r.filter(Boolean).length}
 else if(x==='duel'){const p=S.duels[du.id]||(S.duels[du.id]={r:[],ms:0});Object.assign(Q,{duel:du.id,nom:du.nom,ami:du.ami,list:du.q,i:p.r.length,tot:p.r.length,good:p.r.filter(Boolean).length,ms:p.ms})}
 else Q.list=tire(mix(D));
 go('play')}
const palier=i=>i<10?[0,15]:i<25?[1,12]:i<50?[1,8]:[1,6];
const now=()=>Q.list[Q.i],secs=()=>Q.c.t[0]==='q'?+Q.c.t.slice(1)*1000*(Q.m==='paires'?now().L.length:1):0;
setInterval(()=>{if(view!=='play'||!Q||Q.done||document.hidden)return;Q.ms+=100;const b=$('.bar.t i');
 if(Q.left){Q.left-=100;if(b)b.style.width=Math.max(0,Q.left/(+Q.c.t.slice(1)*10))+'%';if(Q.left<=0){Q.left=0;if(Q.m==='cite'){giveup('Temps écoulé');return}Q.stop='Temps écoulé';go('end')}}
 else if(Q.ql){Q.ql-=100;if(Q.x==='subite'&&Q.ql>0&&Q.ql<=3000&&Q.ql%500===0&&(Q.ql<=1500||Q.ql%1000===0))son('tic',Q.ql<=1500);if(b)b.style.width=Math.max(0,Q.ql/secs()*100)+'%';if(Q.ql<=0){Q.ql=0;Q.m==='paires'?finManche('Temps écoulé'):juge(false,'Temps écoulé')}}},100);
const tete=()=>`<div class="hd"><button data-quit>Quitter</button><span id="ct"></span></div><div class="bar"><i style="width:${Q.x==='subite'?Math.min(1,Q.i/(S.best.subite||10))*100:Q.i/Q.list.length*100}%"></i></div>${Q.c.t==='0'||Q.m==='fiches'?'':'<div class="bar t"><i style="width:100%"></i></div>'}`;
const compte=()=>{if(Q.x==='subite'){const b=S.best.subite||0;$('#ct').textContent=`${Q.good} de suite${b?Q.good>b?', record battu !':', record '+b:''}`;return}$('#ct').textContent=(Q.m==='cite'?`${Q.found.length} sur ${Q.ids.length}`:`${Q.i+1} sur ${Q.list.length}`)+(Q.c.vies?`, ${Q.vies} erreur${Q.vies>1?'s':''} possible${Q.vies>1?'s':''}`:'')};
const cote=(x,k)=>F[k].img?G.montre(by[x],k,1):esc(by[x][k]);
function play(){
 if(Q.x==='subite'){const[l,t]=palier(Q.i);Q.c.lv=l;Q.c.t='q'+t;if(Q.i>=Q.list.length)Q.list.push(...tire(mix(D)))}
 if(Q.i>=Q.list.length)return go('end');
 unmap();Q.done=false;Q.sel=null;Q.ql=secs();const q=now(),m=Q.m;if(q.or==null)q.or=!Q.x&&['quiz','loc','vf'].includes(m)&&!q.re&&rnd(12)===0;
 app.innerHTML=`<div id="play">${tete()}<div id="z"></div></div>`;const z=$('#z');z.style.cssText='display:grid;gap:14px';compte();if(q.or)z.insertAdjacentHTML('beforebegin','<p class="or">Question en or : XP × 5</p>');
 if(m==='paires')return manche();if(m==='cite')return citer();
 const d=by[q.id],lv=Q.c.lv;
 const donne=q.a==='loc'?'<div class="mapbox" id="mp"></div>':`<div class="show" id="gv">${G.montre(d,q.a)}</div>`;
 if(m==='fiches')z.innerHTML=donne,barre('',`<button class="y grow" data-flip>Retourner</button>`);
 else if(m==='vf')z.innerHTML=donne+`<p class="qq">${F[q.b].vf} :</p><div class="show">${G.montre(by[q.x],q.b)}</div>`,barre('','<button class="grow" data-vf="0">Faux</button><button class="y grow" data-vf="1">Vrai</button>');
 else if(m==='loc'){z.innerHTML=`<p class="qq">${G.txt.ou}</p>${donne}<div class="mapbox big" id="mp"></div>`;barre('',`<button data-skip>Je ne sais pas</button><button class="y grow" data-ok disabled>Valider</button>`)}
 else{z.innerHTML=donne+`<p class="qq">${F[q.b].q}</p><div id="an"></div>`;const ecrit=lv===2&&!F[q.b].img;
  if(ecrit){const n=q.b==='num';$('#an').innerHTML=`<form><input id="rep" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" ${n?'inputmode="numeric" maxlength="3"':''} placeholder="Ta réponse" aria-label="Ta réponse">${n?'<button type="button" data-ch="A">A</button><button type="button" data-ch="B">B</button>':''}<button class="y">Valider</button></form><button data-skip style="width:100%;margin-top:8px">Je ne sais pas</button>`;$('#rep').focus({preventScroll:true})}
  else{q.op=q.op||mix([d.id,...leurres(d,q.b,[2,5,5][lv],q.a,Q.x?3:0)]);$('#an').innerHTML=`<div class="ops ${F[q.b].img||q.b==='num'&&lv||q.op.length>4?'g':''}">${q.op.map(i=>`<button class="op" data-op="${i}">${cote(i,q.b)}</button>`).join('')}</div>`}}
 if($('#mp'))poser(d)}
function poser(d){const q=now(),L=Q.m==='loc',lv=Q.c.lv;
 carte=G.carte($('#mp'),{jeu:true,cls:x=>Q.done?(x===d?'ok':x.id===Q.sel?'ko':'q'):L?(x.id===Q.sel&&lv<2?'h':lv===0&&x.r!==d.r?'x':'q'):x===d?'h':'q',bords:()=>!L||lv<2||Q.done,pick:L?id=>{if(Q.done)return;Q.sel=id;carte.paint();$('[data-ok]').disabled=!id}:null,zone:L&&lv===0?d.r:null});
 if(!L)carte.vise(d.id)}
function barre(t,b,v){let f=$('#fb');if(!f){f=document.createElement('div');f.id='fb';app.append(f)}f.style.setProperty('--v',v||'var(--line)');f.innerHTML=`<div aria-live="polite">${t}<div class="row">${b}</div></div>`}
const dist=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]};
const noms=(d,k)=>[d[k],...((d.alias||{})[k]||[])].map(norm);
function verif(v,d,k,a){
 if(k==='num')return v.trim().toUpperCase().replace(/^20(?=[AB])/,'2').replace(/^(\d)$/,'0$1')===d.num;
 const x=norm(v);if(!x)return false;const ok=[d,...(a==='drap'?D.filter(e=>jum(d,e)):[])];
 if(ok.some(e=>noms(e,k).includes(x)))return true;if(D.some(e=>noms(e,k).includes(x)))return false; // « Loire » ne vaut pas « Loiret »
 return ok.some(e=>noms(e,k).some(b=>dist(x,b)<=(b.length>9?2:b.length>4?1:0)))}
const point=(d,k,n)=>{const s=S.sc[d.id]||(S.sc[d.id]={}),v=s[k]||0;if(n<0){const p=S.pt[d.id];if(p&&p[k])p[k]=Math.max(0,p[k]+n)}s[k]=n<0?Math.max(0,v+n):Math.max(v,Math.min(preuve(Q.m,Q.c.lv)?ACQUIS:PLAFOND,v+n))};
const gagne=(d,k)=>{let n=GAIN[Q.m][Q.c.lv];Q.deja=false;const av=entier(d);
 if(unique(Q.m)){const p=S.pt[d.id]||(S.pt[d.id]={}),v=p[k]||0;p[k]=Math.max(v,n);n=p[k]-v;Q.deja=!n} // S.pt : part déjà apportée par ces deux jeux
 point(d,k,n);
 if(!av&&entier(d)){Q.ev.push(['Département acquis',d.nom]);if(D.every(x=>x.r!==d.r||entier(x)))Q.ev.push(['Région acquise',d.r])}};
const etat=(d,k)=>{const n=sc(d,k),l=D.filter(x=>x.r===d.r);return `<span>${n<ACQUIS?`${lab(k)} : ${fr(n)} sur 3${n===PLAFOND&&!preuve(Q.m,Q.c.lv)?'. Termine en Difficile':Q.deja?'. Points déjà comptés':''}`:l.every(entier)?`Région acquise : ${d.r}`:entier(d)?`Département acquis : ${d.nom}`:`${lab(k)} : acquis`}</span>`};
const rate=id=>{Q.serie=0;if(!Q.miss.includes(id))Q.miss.push(id);if(Q.c.vies)Q.vies--};
const fini=()=>Q.c.vies&&Q.vies<=0;
const juste=()=>{Q.serie++;Q.top=Math.max(Q.top,Q.serie)};
function juge(ok,pourquoi){
 if(Q.done)return;Q.done=true;const q=now(),d=by[q.id];let gain=0;if(!q.re)Q.tot++;if(Q.x==='defi'&&S.defi.d===Q.jour)S.defi.r.push(ok?1:0);if(Q.x==='duel')Object.assign(S.duels[Q.duel],{r:[...S.duels[Q.duel].r,ok?1:0],ms:Q.ms});
 Q.deja=false;
 if(ok){if(!q.re)Q.good++;juste();if(!q.re){gagne(d,cle(q.a,q.b));if(q.b==='nom'&&$('#rep'))gagne(d,'nom');gain=reussi(q.or)}son(q.or?'or':'juste',Q.serie)} // écrire le nom prouve aussi qu'on le connaît
 else{if(Q.x==='subite'){son('bombe');boum()}else son('rate');rate(q.id);point(d,cle(q.a,q.b),-1);if(Q.c.re&&!fini()&&(q.re||0)<2){const r={id:q.id,a:q.a,b:q.b,re:(q.re||0)+1};if(Q.m==='vf')pile(r,Q.c.lv);remet(r)}}
 save();compte();
 if($('#rep'))$('#rep').blur();
 for(const b of $$('[data-op]')){b.disabled=true;b.classList.add(b.dataset.op===d.id?'ok':b.dataset.op===Q.sel?'ko':'di')}
 if(Q.m==='loc'||q.a==='loc'){let km='';if(Q.m==='loc'&&!ok&&carte.ecart)km=carte.ecart(d.id);carte.paint();carte.vise(d.id);if(km)pourquoi=(pourquoi||'Raté')+', '+km}
 if($('#gv')){$('#gv').innerHTML=G.fiche(d);if(Q.m==='loc'){$('.qq').remove();$('#z').append($('#gv'));scrollTo(0,0)}}
 if(!$('[data-op]')&&$('#an'))$('#an').innerHTML='';
 const txt=`<strong>${ok?(Q.serie>2?`Juste, ${Q.serie} de suite`:'Juste'):pourquoi||'Raté'}${gain?` <em>+${gain} XP${combo()>1?` (série × ${combo()})`:''}</em>`:''}</strong>`+(ok?'':`<span>${d.nom}, ${G.resume(d)}</span>`)+(ok&&q.re?'':etat(d,cle(q.a,q.b)));
 barre(txt,`${Q.x?'':`<button data-ex="${d.id}">Je connais, retirer</button>`}<button class="y grow" data-next>${fini()?'Voir le résultat':'Suivant'}</button>`,ok?'var(--ok)':'var(--ko)');$('[data-next]').focus({preventScroll:true});
 if(ok&&Q.c.suite&&!fini())vite=setTimeout(next,Q.m==='vf'?700:Q.x?900:1300)}
function next(){clearTimeout(vite);if(fini()){Q.stop=Q.x?'Mort subite':'Plus d\'erreur permise';return go('end')}Q.i++;go(Q.i<Q.list.length?'play':'end')}

// Relier
function manche(){const q=now();const b=(i,s)=>`<button data-p="${s}:${i}" class="${q.ok.includes(i)?'ok':''}" ${q.ok.includes(i)?'disabled':''}>${cote(i,q[s])}</button>`;
 $('#z').innerHTML=`<p class="qq">Relie ${F[q.a].nom.toLowerCase()} et ${F[q.b].nom.toLowerCase()}</p><div class="duo"><div>${q.L.map(i=>b(i,'a')).join('')}</div><div>${q.R.map(i=>b(i,'b')).join('')}</div></div>`}
function relie(el){const q=now(),[s,i]=el.dataset.p.split(':');if(Q.done)return;
 if(!Q.sel||Q.sel[0]===s){$$('.duo .sel').forEach(x=>x.classList.remove('sel'));Q.sel=[s,i];el.classList.add('sel');return}
 const [t,j]=Q.sel,o=$(`[data-p="${t}:${j}"]`);Q.sel=null;o.classList.remove('sel');
 if(i===j){q.ok.push(i);for(const x of[el,o]){x.classList.add('ok');x.disabled=true}Q.tot++;if(!q.bad.includes(i)){Q.good++;juste();gagne(by[i],cle(q.a,q.b));reussi();son('juste',Q.serie)}save();if(q.ok.length===q.L.length)finManche()}
 else{const g=s==='a'?i:j;if(!q.bad.includes(g)){q.bad.push(g);point(by[g],cle(q.a,q.b),-1)}rate(g);son('rate');compte();for(const x of[el,o]){x.classList.remove('ko');void x.offsetWidth;x.classList.add('ko');setTimeout(()=>x.classList.remove('ko'),600)}if(fini())finManche('Plus d\'erreur permise')}}
function finManche(t){const q=now();Q.done=true;const r=q.L.filter(i=>!q.ok.includes(i));r.forEach(i=>{Q.tot++;if(!Q.miss.includes(i))Q.miss.push(i)});save();
 const last=fini()||Q.i===Q.list.length-1;
 barre(`<strong>${t||(q.bad.length?'Manche finie':'Manche parfaite')}</strong>${r.length?`<span>${r.map(i=>`${G.court(by[i],q.a)} : ${G.court(by[i],q.b)}`).join(', ')}</span>`:''}`,`<button class="y grow" data-next>${last?'Voir le résultat':'Manche suivante'}</button>`,t?'var(--ko)':'var(--ok)')}

// Tous les citer
function citer(){const lv=Q.c.lv;
 $('#z').innerHTML=`<div class="stick"><input id="rep" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="${F[Q.k].tape}" aria-label="Ta réponse"></div><div class="mapbox" id="mp"></div><div id="li"></div>`;
 carte=G.carte($('#mp'),{jeu:true,cls:d=>Q.found.includes(d.id)?'ok':Q.done&&Q.ids.includes(d.id)?'ko':Q.ids.includes(d.id)?'q':'x',bords:()=>lv<2||Q.done});
 $('#rep').addEventListener('input',()=>{if(lv<2)tape(false)});$('#rep').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();tape(true)}});$('#rep').focus({preventScroll:true});
 barre('','<button class="grow" data-give>J\'arrête, montre-moi le reste</button>');liste()}
function liste(){const lv=Q.c.lv,k=Q.k;
 $('#li').innerHTML=GR.map(r=>{const l=Q.ids.map(i=>by[i]).filter(d=>d.r===r);if(!l.length)return'';const f=l.filter(d=>Q.found.includes(d.id)),show=lv<2||Q.done;if(!show&&!f.length)return'';
 return `<h3>${r}${show?` ${f.length}/${l.length}`:''}</h3><p class="blk">${l.map(d=>Q.found.includes(d.id)?`<span class="f">${d[k]}</span>`:Q.done?`<span class="m">${d[k]}</span>`:lv===0?`<span>${G.indice(d,k)}</span>`:'').join('')}</p>`}).join('')}
function tape(entree){const r=$('#rep'),x=norm(r.value);if(!x||Q.done)return;const reste=Q.ids.filter(i=>!Q.found.includes(i)).map(i=>by[i]);
 const hit=reste.filter(d=>noms(d,Q.k).includes(x));
 if(hit.length&&(entree||!reste.some(d=>!hit.includes(d)&&noms(d,Q.k).some(n=>n.startsWith(x))))){hit.forEach(d=>{Q.found.push(d.id);juste();gagne(d,Q.k);reussi()});son('juste',Q.serie);save();r.value='';compte();liste();carte.paint();carte.vise(hit[0].id,true);barre(`<strong>${hit[0][Q.k]}</strong>${etat(hit[0],Q.k)}`,'<button class="grow" data-give>J\'arrête, montre-moi le reste</button>','var(--ok)');if(Q.found.length===Q.ids.length)giveup('Tu les as tous !')}
 else if(entree){const deja=Q.ids.some(i=>Q.found.includes(i)&&noms(by[i],Q.k).includes(x));if(!deja&&Q.c.vies)Q.vies--;compte();r.select();barre(`<strong>${deja?'Déjà trouvé':'Pas dans la liste'}</strong>`,'<button class="grow" data-give>J\'arrête, montre-moi le reste</button>',deja?'var(--b)':'var(--ko)');if(fini())giveup('Plus d\'erreur permise')}}
function giveup(t){Q.done=true;Q.good=Q.found.length;Q.tot=Q.ids.length;Q.miss=Q.ids.filter(i=>!Q.found.includes(i));$('.stick').hidden=true;$('.stick').style.display='none';liste();carte.paint();$('#rep').blur();barre(`<strong>${t||'Partie arrêtée'}</strong>`,'<button class="y grow" data-end>Voir le résultat</button>',Q.miss.length?'var(--ko)':'var(--ok)')}

function end(){
 const f=Q.m==='fiches',p=Q.tot?Math.round(Q.good/Q.tot*100):0,k=Q.x||Q.m+Q.c.lv,rec=S.best[k]||0;if(!f&&Q.top>rec){S.best[k]=Q.top;save()}
 const t=Math.round(Q.ms/1000),mi=Q.miss.map(i=>by[i]);
 const bat=Q.x==='subite'&&Q.good>rec,but=BUT-auj();
 app.innerHTML=`<div id="end"><h1>${bat?'Nouveau record !':Q.x==='defi'?'Défi du jour':Q.x==='duel'?'Duel contre '+esc(Q.nom):Q.stop||(f?'Fiches terminées':mi.length?'Partie terminée':'Sans faute !')}</h1>${f?'':`<p><span class="big">${Q.good}</span> <b>${Q.x==='subite'?'de suite':'sur '+Q.tot}</b></p>${Q.x==='subite'&&!bat?`<p class="pres">${rec-Q.good?`Encore ${rec-Q.good+1} pour battre ton record de ${rec}.`:rec?'Record égalé. Encore une et tu le bats.':'La prochaine sera la bonne.'}</p>`:''}${Q.x==='defi'?`<p class="gr">${grille()}</p>`:''}${Q.x==='duel'?`<p class="gr">${S.duels[Q.duel].r.map(x=>x?'🟩':'🟥').join('')}</p>`:''}<div id="res">${Q.x==='duel'?'<p>Envoi du score…</p>':''}</div>${Q.ev.map(([t,n])=>`<div class="ev"><small>${t}</small><b>${n}</b></div>`).join('')}<div>${Q.xp?`<p class="gx">+${Q.xp} XP</p>`:''}${barreXP()}${but>0?`<p class="s">Encore ${but} bonne${but>1?'s':''} réponse${but>1?'s':''} aujourd'hui pour ta flamme.</p>`:''}</div><div class="facts"><div><b>${p} %</b><small>réussite</small></div><div><b>${Q.top}</b><small>${Q.top>rec&&Q.top>1?'de suite, record !':'de suite'}</small></div><div><b>${t>59?Math.floor(t/60)+' min '+String(t%60).padStart(2,'0'):t+' s'}</b><small>de jeu</small></div></div>`}
 <div class="row">${Q.x==='defi'?'<button class="y grow" data-part>Partager mon score</button><button class="grow" data-subite>Mort subite</button>':Q.x==='duel'?`<button class="y grow" data-amis>Voir mes amis</button><button class="grow" data-el="defie:${Q.ami}">Nouveau duel</button>`:Q.x?'<button class="y grow gros" data-subite>Rejouer</button>':`${mi.length?'<button class="y grow" data-redo>Refaire mes erreurs</button>':''}<button class="grow ${mi.length?'':'y'}" data-again>Rejouer</button><button class="grow" data-go="setup">Changer les réglages</button>`}<button class="grow" data-go="home">Autres jeux</button></div>
 ${mi.length?`<h2>À retravailler</h2><div class="miss">${mi.map(G.ligne).join('')}</div>`:''}</div>`;
 if(bat||Q.ev.length||Q.x==='defi'&&Q.good===Q.tot)fete();
 if(!Q.fin){Q.fin=true;if(bat)Q.record=Q.good;EL?.finPartie(Q)}}
async function partage(b){const t=`Quiz France, défi du ${new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long'})} : ${S.defi.r.filter(Boolean).length} sur 10\n${grille()}\n${location.origin+location.pathname}`;
 try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);b.textContent='Copié'}}catch(e){if(e.name!=='AbortError')b.textContent='Partage impossible ici'}}

// ---- Gestes ----
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const s=b.dataset,h=k=>k in s;if(!['op','vf','p','ok','skip','give','son'].some(h)&&b.type!=='submit')son('touche');
 if(h('subite'))speciale('subite');else if(h('defi'))speciale('defi');else if(h('part'))partage(b);else if(h('son')){S.son=!S.son;save();b.textContent='Son : '+(S.son?'oui':'non');S.son?son('fete'):dort()}
 else if(h('mode')){mode=s.mode;go('setup')}else if(h('go'))go(s.go);else if(h('vue')){S.vue=s.vue;save();vues()}
 else if(h('tog')){toggle(s.tog);b.textContent=inn(by[s.tog])?'Je connais, retirer des jeux':'Remettre dans les jeux'}
 else if(h('set')){const[k,v]=s.set.split(':'),c=cfg(mode);c[k]=k==='t'?v:k==='re'||k==='suite'?v==='1':+v;save();opts();nb()}
 else if(h('info')){const c=cfg(mode),k=s.info;c.info=k==='*'?infos(mode):mode==='cite'?[k]:c.info.includes(k)?c.info.filter(x=>x!==k):[...c.info,k];if(!c.info.length)c.info=[k];save();opts();nb()}
 else if(h('auto')){S.auto=!S.auto;save();opts();nb()}
 else if(h('all')){S.out=s.all==='1'?[]:D.map(d=>d.id);save();zones()}
 else if(h('zone')){const l=D.filter(d=>d.r===s.zone),on=l.some(inn);S.out=S.out.filter(i=>by[i].r!==s.zone);if(on)S.out.push(...l.map(d=>d.id));save();zones()}
 else if(h('it')){toggle(s.it);zones()}
 else if(b.id==='start')start();
 else if(h('quit')){Q=null;go(MODES[mode].x?'home':'setup')}
 else if(h('op')){if(!Q.done){Q.sel=s.op;juge(s.op===now().id)}}
 else if(h('vf')){const q=now();juge((s.vf==='1')===q.v,q.v?'Raté, c\'était vrai':'Raté, c\'était faux')}
 else if(h('ok'))juge(Q.sel===now().id,Q.sel?'Raté : '+by[Q.sel].nom:'Raté');
 else if(h('skip'))juge(false,'À retenir');
 else if(h('ch')){$('#rep').value+=s.ch;$('#rep').focus()}
 else if(h('p'))relie(b);
 else if(h('flip')){const d=by[now().id];Q.done=true;unmap();$('#z').innerHTML=`<div class="show">${G.fiche(d)}</div>${d.loc===false?'':'<div class="mapbox" id="mp"></div>'}`;if($('#mp')){carte=G.carte($('#mp'),{jeu:true,cls:x=>x===d?'h':'q',bords:()=>true});carte.vise(d.id)}
  barre('',`<button data-ex="${d.id}">Retirer</button><button class="grow" data-fi="0">À revoir</button><button class="y grow" data-fi="1">Je savais</button>`)}
 else if(h('fi')){const q=now();if(s.fi==='0'){if(!Q.miss.includes(q.id))Q.miss.push(q.id);remet({...q})}next()}
 else if(h('ex')){if(inn(by[s.ex]))toggle(s.ex);Q.list=Q.list.filter((q,i)=>i<=Q.i||q.id!==s.ex);next()}
 else if(h('next'))next();else if(h('give'))giveup();else if(h('end'))go('end');
 else if(h('redo'))start(Q.miss);else if(h('again'))pool(mode).length?start():go('setup')});
document.addEventListener('submit',e=>{if(e.target.closest('#amis'))return;e.preventDefault();const v=$('#rep').value,q=now();if(v.trim())juge(verif(v,by[q.id],q.b,q.a))});
document.addEventListener('keydown',e=>{if(view==='play'&&!Q.done&&/^[1-6]$/.test(e.key)&&e.target.tagName!=='INPUT')$$('[data-op]')[e.key-1]?.click()});

const EL=window.EN_LIGNE&&window.EL?window.EL({app,esc,D,by,F,val,S:()=>S,save,go,fete,jourNo,vue:()=>view,questions:dix,duel:(id,q,nom,ami)=>speciale('duel',{id,q,nom,ami}),rang:x=>RANGS[rang(x)][0],
 stats:()=>({xp:S.xp,record:S.best.subite||0,flamme:S.flamme.n,flamme_jour:S.flamme.d,acquis:D.filter(entier).length}),
 peint:v=>{if(view!==v)return;const y=scrollY;v==='amis'?EL.vue():go(v);scrollTo(0,y)},
 remplace:d=>{const son=S.son;S=Object.assign(neuf(),d||{xp:0,son});if(S.xp==null)S.xp=0;save()}}):null;
if(S.xp==null)S.xp=Math.round(D.reduce((t,d)=>t+total(d),0)*10); // les points déjà gagnés donnent l'XP de départ
// Reprise si la page se recharge en pleine partie
const hot=window.claude?.hot;hot?.snapshot?.(()=>({view,mode,Q}));
const boot=d=>{if(d?.mode&&MODES[d.mode])mode=d.mode;if(d?.Q&&d.view==='play'){Q=d.Q;if(Q.done&&Q.m!=='cite')Q.i++;go('play')}else go(d?.view==='setup'?'setup':'home')};
hot?.ready?hot.ready(boot):boot(hot?.data);
EL?.debut();
}
