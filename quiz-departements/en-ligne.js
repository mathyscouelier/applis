// Jeu en ligne : comptes, amis, duels, classements et fil. Chargé avant moteur.js, qui l'active si window.EN_LIGNE existe.
// Le serveur est décrit dans serveur/schema.sql. Sans réseau, le jeu continue seul et envoie les progrès plus tard.
window.EL=M=>{
const{app,esc,D,by,F}=M,CLE='quiz-france-compte',$=s=>app.querySelector(s);
let moi=null,etat=null,envoi=false,dernier='',info='',onglet='creer',tri='record',secours='',ferme=false;
try{moi=JSON.parse(localStorage.getItem(CLE)||'null')}catch{}
const invit=new URLSearchParams(location.search).get('ami')?.slice(0,16)||'';
if(invit)history.replaceState(null,'',location.pathname);
const garde=()=>{try{moi?localStorage.setItem(CLE,JSON.stringify(moi)):localStorage.removeItem(CLE)}catch{}};
async function rpc(f,p={}){
 let r;try{const s=new AbortController(),t=setTimeout(()=>s.abort(),12000);r=await fetch(`${EN_LIGNE.url}/rest/v1/rpc/ef_${f}`,{method:'POST',signal:s.signal,headers:{apikey:EN_LIGNE.cle,'Content-Type':'application/json'},body:JSON.stringify(moi&&!['inscrire','connecter','recuperer'].includes(f)?{jeton:moi.jeton,...p}:p)});clearTimeout(t);r=r.ok?await r.json():{erreur:'Le service en ligne ne répond pas. Réessaie plus tard.'}}
 catch{return{erreur:'Pas de connexion. Réessaie plus tard.',reseau:true}}
 if(r?.erreur==='deconnecte'){moi=null;etat=null;garde();r.erreur='Tu as été déconnecté. Reconnecte-toi.'}
 return r}

// ---- Progrès gardés dans le compte ----
const nu=S=>{const{rev,compte,...d}=S;return d};
const max=(a={},b={})=>{const o={...b};for(const k in a)o[k]=Math.max(a[k]||0,b[k]||0);return o},max2=(a={},b={})=>{const o={...b};for(const k in a)o[k]=max(a[k],b[k]);return o};
const recent=(a,b,n)=>!a?b:!b?a:a.d!==b.d?(a.d>b.d?a:b):n(a)>=n(b)?a:b;
const fusion=(a,b)=>({...b,...a,sc:max2(a.sc,b.sc),pt:max2(a.pt,b.pt),best:max(a.best,b.best),xp:Math.max(a.xp||0,b.xp||0),flamme:{...recent(a.flamme,b.flamme,f=>f.n),max:Math.max(a.flamme?.max||0,b.flamme?.max||0)},jour:recent(a.jour,b.jour,j=>j.n),defi:recent(a.defi,b.defi,d=>d.r.length),
 duels:Object.fromEntries([...new Set([...Object.keys(a.duels||{}),...Object.keys(b.duels||{})])].map(k=>{const x=a.duels?.[k],y=b.duels?.[k];return[k,!y||x&&x.r.length>=y.r.length?x:y]}))});
async function pousse(encore=true){
 if(!moi||envoi)return;const S=M.S(),t=JSON.stringify(nu(S));if(t===dernier&&encore!=='force')return;
 envoi=true;const r=await rpc('pousser',{donnees:nu(S),rev:S.rev||0,stats:M.stats()});envoi=false;
 if(r.erreur||!moi)return;
 if(r.conflit){M.remplace({...fusion(nu(M.S()),r.donnees||{}),rev:r.rev,compte:moi.id});if(encore)await pousse(false);M.peint('home');return}
 S.rev=r.rev;S.compte=moi.id;dernier=t;M.save()}
async function entre(r){ // après connexion ou inscription
 moi={jeton:r.jeton,id:r.id,nom:r.nom};garde();const S=M.S(),autre=S.compte&&S.compte!==r.id;
 if(autre)M.remplace({...(r.donnees||{}),rev:r.rev,compte:r.id});
 else M.remplace({...(r.donnees?fusion(nu(S),r.donnees):nu(S)),rev:r.rev,compte:r.id});
 dernier='';secours=r.secours||'';info='';await pousse();await maj()}
async function sort(){ // les progrès sont dans le compte : on vide cet appareil seulement s'ils sont bien envoyés
 await pousse('force');if(!moi)return;if(dernier!==JSON.stringify(nu(M.S()))){info='Tes derniers progrès ne sont pas envoyés. Réessaie avec du réseau.';return}
 await rpc('deconnecter');oublie()}
const oublie=()=>{moi=null;etat=null;garde();dernier='';M.remplace(null)};

// ---- État : amis, duels, fil ----
const valide=q=>Array.isArray(q)&&q.length===10&&q.every(x=>x&&by[x.id]&&Object.hasOwn(F,x.a)&&Object.hasOwn(F,x.b)&&x.b!=='loc'&&M.val(by[x.id],x.a)&&M.val(by[x.id],x.b)&&Array.isArray(x.op)&&x.op.length<=6&&x.op.includes(x.id)&&x.op.every(i=>by[i]));
async function maj(){if(!moi)return;const r=await rpc('etat',{jour:M.jourNo()});if(!r.erreur){etat=r;etat.duels=r.duels.filter(d=>d.moi||valide(d.questions));ferme=false;
  if(M.vue()!=='play')for(const id in M.S().duels)if(!etat.duels.some(d=>d.id===id))delete M.S().duels[id];
  for(const d of etat.duels){const p=M.S().duels[d.id];if(!d.moi&&p?.r.length===10)rpc('finir',{duel:d.id,r:p.r.join(''),ms:p.ms})}
  const df=M.S().defi;if(df.d===M.jourNo()&&df.r.length===10&&!r.classement.find(x=>x.id===moi.id)?.defi)rpc('jour',{jour:df.d,r:df.r.join('')})}
 else ferme=!!r.reseau||ferme;pastille();const i=document.activeElement;if(!(i?.tagName==='INPUT'&&i.value))M.peint('amis')}
const aJouer=()=>etat?etat.duels.filter(d=>!d.moi):[],nb=()=>etat?aJouer().filter(d=>d.recu).length+etat.recues.length:0;
const pastille=()=>{const b=document.querySelector('[data-amis]');if(b)b.outerHTML=carte()};
function carte(){const n=nb(),t=!moi?'Crée ton compte, ajoute tes amis et défie-les.':aJouer().find(d=>d.recu)?`${aJouer().find(d=>d.recu).nom} te défie !`:n?'Tu as une demande d\'ami.':etat&&etat.classement.length<2?'Ajoute un ami pour lancer un duel.':'Duels, classements et nouvelles.';
 return `<button class="amis" data-amis><b>Amis${n?` <i>${n}</i>`:''}</b><span>${esc(t)}</span></button>`}

// ---- Écran Amis ----
const pts=r=>[...r].filter(x=>x==='1').length,sec=ms=>`${Math.round(ms/1000)} s`,quand=t=>{const m=(Date.now()-new Date(t))/6e4;return m<2?'à l\'instant':m<60?`il y a ${Math.floor(m)} min`:m<1440?`il y a ${Math.floor(m/60)} h`:`il y a ${Math.floor(m/1440)} j`};
const issue=d=>{const a=pts(d.moi),b=pts(d.lui);return a!==b?Math.sign(a-b):Math.sign(d.lui_ms-d.moi_ms)};
const verdict=(d,nom)=>!d.lui?`${pts(d.moi)} sur 10. Au tour de ${esc(nom)}.`:`${['Perdu','Égalité','Gagné'][issue(d)+1]} : ${pts(d.moi)} à ${pts(d.lui)}${pts(d.moi)===pts(d.lui)?`, au temps (${sec(d.moi_ms)} contre ${sec(d.lui_ms)})`:''}`;
const TRI={record:['Mort subite',x=>x.record,x=>x.record],defi:['Défi du jour',x=>x.defi?pts(x.defi)+1:0,x=>x.defi?pts(x.defi)+' sur 10':'Pas encore joué'],xp:['XP',x=>x.xp,x=>`${M.rang(x.xp)}, ${x.xp} XP`],acquis:['Départements',x=>x.acquis,x=>x.acquis+' sur 101'],flamme:['Flamme',x=>feu(x),x=>feu(x)+' j']};
const feu=x=>M.jourNo()-x.flamme_jour<=2?x.flamme:0;
const FIL={record:v=>`Record de ${v} en Mort subite`,region:v=>`Région acquise : ${v}`,rang:v=>`Nouveau rang : ${v}`,flamme:v=>`${v} jours de suite`};
const champ=(n,t,l,a)=>`<label>${l}<input name="${n}" type="${t}" autocomplete="${a}" autocapitalize="off" autocorrect="off" spellcheck="false" required ${t==='password'?'minlength="6" maxlength="72"':'maxlength="16"'}></label>`;
function vue(){
 const ouvert=app.querySelector('#amis details')?.open;
 const tete=`<div class="top"><button data-go="home">Retour</button><h1>Amis</h1></div>`,msg=`<p class="info" role="status">${esc(info)}</p>`;
 if(!moi){const o={creer:['Créer mon compte',champ('nom','text','Pseudo','username')+champ('mdp','password','Mot de passe','new-password')+'<p class="s">Pas besoin d\'e-mail. Choisis un mot de passe que tu n\'utilises pas ailleurs. Tes progrès actuels seront gardés dans ton compte.</p>'],entrer:['Me connecter',champ('nom','text','Pseudo','username')+champ('mdp','password','Mot de passe','current-password')],oubli:['Changer mon mot de passe',champ('nom','text','Pseudo','username')+`<label>Code de secours<input name="code" autocomplete="off" maxlength="14" placeholder="XXXX-XXXX-XXXX" required></label>`+champ('mdp','password','Nouveau mot de passe','new-password')]};
  app.innerHTML=`<div id="amis">${tete}${invit?`<p class="gx">${esc(invit)} t'invite à jouer</p>`:''}<div class="row">${[['creer','Nouveau'],['entrer','J\'ai un compte'],['oubli','Mot de passe oublié']].map(([k,t])=>`<button class="pill" data-el="onglet:${k}" aria-pressed="${onglet===k}">${t}</button>`).join('')}</div>${msg}<form class="cpt" data-f="${onglet}">${o[onglet][1]}<button class="y">${o[onglet][0]}</button></form></div>`;return}
 if(secours){app.innerHTML=`<div id="amis">${tete}<h2>Note ton code de secours</h2><p>C'est le seul moyen de retrouver ton compte si tu oublies ton mot de passe. Il ne s'affichera plus.</p><p class="code">${esc(secours)}</p><div class="row"><button class="grow" data-el="copie">Copier</button><button class="y grow" data-el="note">C'est noté</button></div>${msg}</div>`;return}
 if(!etat){app.innerHTML=`<div id="amis">${tete}<p>${ferme?'Pas de connexion. Le reste du jeu marche quand même.':'Chargement…'}</p>${ferme?'<button data-el="maj">Réessayer</button>':''}</div>`;return}
 const amis=etat.classement.filter(x=>x.id!==moi.id),cl=[...etat.classement].sort((a,b)=>TRI[tri][1](b)-TRI[tri][1](a)||a.nom.localeCompare(b.nom)),jeux=aJouer(),finis=etat.duels.filter(d=>d.moi).slice(0,8);
 app.innerHTML=`<div id="amis">${tete}${msg}
 ${etat.recues.map(x=>`<div class="lig fort"><b>${esc(x.nom)} veut être ton ami</b><span class="row"><button class="y" data-el="oui:${x.id}">Accepter</button><button data-el="non:${x.id}">Refuser</button></span></div>`).join('')}
 ${jeux.map(d=>`<div class="lig fort"><b>${d.recu?`${esc(d.nom)} te défie`:`Ton défi contre ${esc(d.nom)}`}</b><small>${d.lui?`${pts(d.lui)} sur 10 à battre`:'10 questions, 20 s chacune'}</small><button class="y" data-el="joue:${d.id}">${M.S().duels[d.id]?.r.length?'Reprendre':'Jouer'}</button></div>`).join('')}
 <section><h2>Classement</h2><div class="row">${Object.entries(TRI).map(([k,t])=>`<button class="pill" data-el="tri:${k}" aria-pressed="${tri===k}">${t[0]}</button>`).join('')}</div><ol class="cl">${cl.map((x,i)=>`<li class="${x.id===moi.id?'moi':''}"><b>${i+1}</b><span>${esc(x.nom)}<small>${TRI[tri][2](x)}</small></span>${x.id===moi.id?'':`<button class="y" data-el="defie:${x.id}">Défier</button>`}</li>`).join('')}</ol></section>
 <section><h2>Ajouter un ami</h2><form data-f="ami"><input name="nom" id="ajout" maxlength="16" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Son pseudo" aria-label="Pseudo de ton ami" value="${amis.some(x=>x.nom.toLowerCase()===invit.toLowerCase())?'':esc(invit)}" required><button class="y">Ajouter</button></form><button data-el="invite">Envoyer mon lien d'invitation</button>${etat.envoyees.length?`<p class="s">En attente : ${etat.envoyees.map(x=>esc(x.nom)).join(', ')}</p>`:''}</section>
 ${finis.length?`<section><h2>Derniers duels</h2>${finis.map(d=>`<div class="lig ${d.lui?['ko','','ok'][issue(d)+1]:''}"><b>${esc(d.nom)}</b><small>${verdict(d,d.nom)}</small>${d.lui&&amis.some(x=>x.id===d.ami)?`<button data-el="defie:${d.ami}">Revanche</button>`:''}</div>`).join('')}</section>`:''}
 ${etat.fil.length?`<section><h2>Nouvelles</h2>${etat.fil.filter(f=>FIL[f.type]).map(f=>`<div class="lig"><b>${f.moi?'Toi':esc(f.nom)}</b><small>${esc(FIL[f.type](f.valeur))}, ${quand(f.cree)}${f.bravos?`. ${f.bravos} bravo${f.bravos>1?'s':''}`:''}</small>${f.moi?'':`<button data-el="bravo:${f.id}" ${f.fait?'disabled':''}>${f.fait?'Bravo envoyé':'Bravo'}</button>`}</div>`).join('')}</section>`:''}
 <details ${ouvert?'open':''}><summary>Mon compte : ${esc(moi.nom)}</summary><p class="s">Le serveur garde ton pseudo, ton mot de passe sous forme brouillée, tes amis, tes duels et tes progrès. Seuls tes amis voient tes scores.</p><div class="row"><button data-el="sort">Me déconnecter</button>${amis.map(x=>`<button data-el="retire:${x.id}">Retirer ${esc(x.nom)}</button>`).join('')}</div><form data-f="suppr">${champ('mdp','password','Mot de passe, pour supprimer le compte','current-password')}<button>Supprimer mon compte</button></form></details></div>`}
const dis=t=>{info=t||'';M.peint('amis')};
async function partage(t){try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);dis('Lien copié.')}}catch(e){if(e.name!=='AbortError')dis('Partage impossible ici.')}}
const actions={
 onglet:k=>{onglet=k;dis()},tri:k=>{tri=k;dis()},maj,note:()=>{secours='';dis()},
 copie:async()=>{try{await navigator.clipboard.writeText(secours);dis('Copié.')}catch{dis('Copie bloquée : note-le à la main.')}},
 oui:async id=>{const r=await rpc('repondre',{ami:id,oui:true});dis(r.erreur);maj()},non:async id=>{const r=await rpc('repondre',{ami:id,oui:false});dis(r.erreur);maj()},
 retire:async(id,b)=>{if(!b.dataset.sur){b.dataset.sur=1;b.textContent='Confirmer ?';return}const r=await rpc('repondre',{ami:id,oui:false});dis(r.erreur);maj()},
 defie:async(id,b)=>{if(b.disabled)return;b.disabled=true;const q=M.questions(),r=await rpc('duel',{ami:id,questions:q});if(r.erreur){b.disabled=false;return dis(r.erreur)}M.duel(r.id,q,etat?.classement.find(x=>x.id===id)?.nom||'',id)},
 joue:id=>{const d=etat.duels.find(x=>x.id===id);if(d)M.duel(d.id,d.questions,d.nom,d.ami)},
 invite:()=>partage(`Viens me battre à Quiz France. Mon pseudo : ${moi.nom}\n${location.origin+location.pathname}?ami=${encodeURIComponent(moi.nom)}`),
 bravo:async(id,b)=>{b.disabled=true;b.textContent='Bravo envoyé';await rpc('bravo',{fil:+id})},
 sort:async()=>{await sort();dis(info)}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if('amis'in b.dataset){info='';M.go('amis');maj();return}
 if(b.dataset.el){const[a,x]=b.dataset.el.split(':');actions[a](x,b)}});
document.addEventListener('submit',async e=>{const f=e.target.closest('#amis form');if(!f)return;e.preventDefault();const b=f.querySelector('button:not([type=button])'),v=Object.fromEntries(new FormData(f)),k=f.dataset.f;if(b.disabled)return;b.disabled=true;
 const nom=(v.nom||'').trim();let r;
 if(k==='ami'){r=await rpc('ami',{nom});dis(r.erreur||(r.ami?`${r.nom} est maintenant ton ami.`:`Demande envoyée à ${r.nom}.`));if(!r.erreur)await maj()}
 else if(k==='suppr'){r=await rpc('supprimer',{mdp:v.mdp});if(!r.erreur)oublie();dis(r.erreur||'Compte supprimé.')}
 else{r=await rpc({creer:'inscrire',entrer:'connecter',oubli:'recuperer'}[k],k==='oubli'?{nom,code:v.code,mdp:v.mdp}:{nom,mdp:v.mdp});if(r.erreur){info=r.erreur;const p=app.querySelector('.info');if(p)p.textContent=info}else await entre(r);if(!r.erreur)dis()}
 b.disabled=false});

// ---- Appels du moteur ----
async function finPartie(Q){ // publie ce qui mérite de l'être, puis envoie les progrès
 const zone=()=>$('#res');if(!moi){if(zone())zone().innerHTML='';return}
 if(Q.x==='duel'){const p=M.S().duels[Q.duel],r=await rpc('finir',{duel:Q.duel,r:p.r.join(''),ms:p.ms});if(zone())zone().innerHTML=r.erreur?`<p>${esc(r.erreur)} Ton score partira plus tard.</p>`:`<div class="ev ${r.lui?['perdu','','',][issue(r)+1]:'att'}"><small>Contre ${esc(Q.nom)}</small><b>${verdict(r,Q.nom)}</b></div>`;if(!r.erreur&&r.lui&&issue(r)>0)M.fete()}
 if(Q.x==='defi'&&Q.good!=null&&M.S().defi.r.length===10){await rpc('jour',{jour:Q.jour,r:M.S().defi.r.join('')});await maj();if(zone()&&etat&&etat.classement.length>1){const l=etat.classement.filter(x=>x.defi).sort((a,b)=>pts(b.defi)-pts(a.defi)),m=l.find(x=>x.id===moi.id);if(m)zone().innerHTML=`<p class="pres">${1+l.filter(x=>pts(x.defi)>pts(m.defi)).length}${l.filter(x=>pts(x.defi)>pts(m.defi)).length?'e':'er'} sur ${l.length} parmi tes amis aujourd'hui.</p>`}}
 for(const[t,n]of Q.ev){if(t==='Région acquise')await rpc('publier',{type:'region',valeur:n});if(t==='Nouveau rang')await rpc('publier',{type:'rang',valeur:n});if(t==='Flamme'){const j=parseInt(n);if(j===3||j&&j%7===0)await rpc('publier',{type:'flamme',valeur:String(j)})}}
 if(Q.record>=5)await rpc('publier',{type:'record',valeur:String(Q.record)});
 await pousse();maj()}
document.addEventListener('visibilitychange',()=>{document.hidden?pousse():maj()});
setInterval(()=>{if(moi&&!document.hidden&&M.vue()!=='play'&&document.activeElement?.tagName!=='INPUT')maj()},30000);
return{vue,carte,finPartie,connecte:()=>!!moi,debut:()=>{if(invit){if(moi)info=`${invit} t'invite. Appuie sur « Ajouter ».`;M.go('amis')}if(moi)pousse('force').then(maj)}}};
