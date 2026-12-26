// Jeu en ligne : comptes, amis, duels, classements et fil. Chargé avant moteur.js, qui l'active si window.EN_LIGNE existe.
// Le serveur est décrit dans serveur/schema.sql. Sans réseau, le jeu continue seul et envoie les progrès plus tard.
window.EL=M=>{
const{app,esc,D,by,F}=M,CLE='quiz-france-compte',$=s=>app.querySelector(s);
let moi=null,etat=null,envoi=false,dernier='',info='',onglet='creer',page='duels',ajout=false,tri='record',secours='',ferme=false;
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
 dernier='';secours=r.secours||'';info='';ajout=!!invit;await pousse();await maj()}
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
const pastille=()=>M.nav();

// ---- Écran Amis ----
const pts=r=>[...r].filter(x=>x==='1').length,sec=ms=>`${Math.round(ms/1000)} s`,quand=t=>{const m=(Date.now()-new Date(t))/6e4;return m<2?'à l\'instant':m<60?`il y a ${Math.floor(m)} min`:m<1440?`il y a ${Math.floor(m/60)} h`:`il y a ${Math.floor(m/1440)} j`};
const issue=d=>{const a=pts(d.moi),b=pts(d.lui);return a!==b?Math.sign(a-b):Math.sign(d.lui_ms-d.moi_ms)};
const score=d=>!d.lui?`${pts(d.moi)}/10, à son tour`:`${['Perdu','Égalité','Gagné'][issue(d)+1]} ${pts(d.moi)}-${pts(d.lui)}${pts(d.moi)===pts(d.lui)?' (temps)':''}`;
const TRI={record:['Mort subite',x=>x.record,x=>x.record],defi:['Défi du jour',x=>x.defi?pts(x.defi)+1:0,x=>x.defi?pts(x.defi)+'/10':'–'],xp:['XP',x=>x.xp,x=>x.xp],acquis:['Départements',x=>x.acquis,x=>x.acquis],flamme:['Flamme',x=>feu(x),x=>feu(x)]};
const feu=x=>M.jourNo()-x.flamme_jour<=2?x.flamme:0;
const FIL={record:v=>`${v} en Mort subite`,region:v=>`${v} acquise`,rang:v=>`Rang ${v}`,flamme:v=>`${v} jours de suite`};
const champ=(n,t,l,a)=>`<label>${l}<input name="${n}" type="${t}" autocomplete="${a}" autocapitalize="off" autocorrect="off" spellcheck="false" required ${t==='password'?'minlength="6" maxlength="72"':'maxlength="16"'}></label>`;
const seg=(a,l,on)=>`<div class="seg">${l.map(([k,t])=>`<button data-el="${a}:${k}" aria-pressed="${on===k}">${t}</button>`).join('')}</div>`,msg=()=>`<p class="info" role="status">${esc(info)}</p>`;
const acces=()=>{const ps=champ('nom','text','Pseudo','username'),o={creer:['Créer mon compte',ps+champ('mdp','password','Mot de passe','new-password')],entrer:['Me connecter',ps+champ('mdp','password','Mot de passe','current-password')],oubli:['Valider',ps+'<label>Code de secours<input name="code" autocomplete="off" maxlength="14" placeholder="XXXX-XXXX-XXXX" required></label>'+champ('mdp','password','Nouveau mot de passe','new-password')]};
 return `${seg('onglet',[['creer','Nouveau'],['entrer','Déjà un compte']],onglet==='creer'?'creer':'entrer')}${msg()}<form class="cpt" data-f="${onglet}">${o[onglet][1]}<button class="y">${o[onglet][0]}</button></form>${onglet==='entrer'?'<button class="lien" data-el="onglet:oubli">Mot de passe oublié</button>':''}`};
const codeSecours=()=>`<h2>Note ton code de secours</h2><p>Il sert si tu oublies ton mot de passe. Il ne s'affiche qu'une fois.</p><p class="code">${esc(secours)}</p>${msg()}<div class="row"><button class="grow" data-el="copie">Copier</button><button class="y grow" data-el="note">C'est noté</button></div>`;
function vue(){
 const cadre=(h,b='')=>app.innerHTML=`<div id="amis"><div class="tete"><h1>Amis</h1>${b}</div>${h}</div>`;
 if(!moi)return cadre((invit?`<p class="gx">${esc(invit)} t'invite</p>`:'')+acces());
 if(secours)return cadre(codeSecours());
 if(!etat)return cadre(ferme?'<p>Pas de connexion.</p><button data-el="maj">Réessayer</button>':'<p>Chargement…</p>');
 const amis=etat.classement.filter(x=>x.id!==moi.id).sort((a,b)=>a.nom.localeCompare(b.nom)),seul=!amis.length;
 const lig=(t,d,b,c='')=>`<div class="lig ${c}"><b>${t}</b><small>${d}</small>${b}</div>`;
 if(ajout||seul)return cadre(`${msg()}${demandes()}
  <form data-f="ami"><input name="nom" id="ajout" maxlength="16" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Pseudo de ton ami" aria-label="Pseudo de ton ami" value="${amis.some(x=>x.nom.toLowerCase()===invit.toLowerCase())?'':esc(invit)}" required><button class="y">Ajouter</button></form>
  <button data-el="invite">Envoyer une invitation</button>
  ${etat.envoyees.map(x=>lig(esc(x.nom),'En attente',`<button data-el="retire:${x.id}">Annuler</button>`)).join('')}
  ${amis.map(x=>lig(esc(x.nom),'',`<button data-el="retire:${x.id}">Retirer</button>`)).join('')}`,seul?'':'<button data-el="plus">Fermer</button>');
 let h;
 if(page==='duels')h=demandes()+aJouer().map(d=>lig(d.recu?`${esc(d.nom)} te défie`:`Contre ${esc(d.nom)}`,d.lui?`${pts(d.lui)}/10 à battre`:'',`<button class="y" data-el="joue:${d.id}">${M.S().duels[d.id]?.r.length?'Reprendre':'Jouer'}</button>`,'fort')).join('')
  +amis.filter(x=>!aJouer().some(d=>d.ami===x.id)).map(x=>{const d=etat.duels.find(d=>d.ami===x.id&&d.moi);return lig(esc(x.nom),d?score(d):'',`<button class="y" data-el="defie:${x.id}">Défier</button>`,d?.lui?['ko','','ok'][issue(d)+1]:'')}).join('');
 if(page==='cl')h=`<div class="row defile">${Object.entries(TRI).map(([k,t])=>`<button class="pill" data-el="tri:${k}" aria-pressed="${tri===k}">${t[0]}</button>`).join('')}</div><ol class="cl">${[...etat.classement].sort((a,b)=>TRI[tri][1](b)-TRI[tri][1](a)||a.nom.localeCompare(b.nom)).map((x,i)=>`<li class="${x.id===moi.id?'moi':''}"><b>${i+1}</b><span>${esc(x.nom)}</span><strong>${TRI[tri][2](x)}</strong></li>`).join('')}</ol>`;
 if(page==='fil')h=etat.fil.filter(f=>FIL[f.type]).map(f=>lig(`${f.moi?'Toi':esc(f.nom)} : ${esc(FIL[f.type](f.valeur))}`,quand(f.cree)+(f.bravos?`, ${f.bravos} bravo${f.bravos>1?'s':''}`:''),f.moi?'':`<button data-el="bravo:${f.id}" ${f.fait?'disabled':''}>Bravo</button>`)).join('')||'<p class="s">Rien pour l\'instant.</p>';
 cadre(seg('page',[['duels','Duels'],['cl','Classement'],['fil','Nouvelles']],page)+msg()+h,'<button class="y" data-el="plus">Ajouter</button>')}
const demandes=()=>etat.recues.map(x=>`<div class="lig fort"><b>${esc(x.nom)}</b><small>veut être ton ami</small><span class="row"><button class="y" data-el="oui:${x.id}">Accepter</button><button data-el="non:${x.id}">Refuser</button></span></div>`).join('');
const compte=()=>!moi?'<button data-amis>Compte<b>Se connecter</b></button>':`<details><summary>Compte : ${esc(moi.nom)}</summary>${msg()}<button data-el="sort">Me déconnecter</button><form data-f="suppr">${champ('mdp','password','Mot de passe','current-password')}<button>Supprimer mon compte</button></form><p class="s">Seuls tes amis voient ton pseudo et tes scores.</p></details>`;
const dis=t=>{info=t||'';const d=app.querySelector('.menu details:last-of-type')?.open;if(['amis','moi'].includes(M.vue()))M.peint(M.vue());if(d&&moi){const x=app.querySelector('.menu details:last-of-type');if(x)x.open=true}};
async function partage(t){try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);dis('Lien copié.')}}catch(e){if(e.name!=='AbortError')dis('Partage impossible ici.')}}
const actions={
 onglet:k=>{onglet=k;dis()},page:k=>{page=k;dis()},plus:()=>{ajout=!ajout;dis()},tri:k=>{tri=k;dis()},maj,note:()=>{secours='';dis()},
 copie:async()=>{try{await navigator.clipboard.writeText(secours);dis('Copié.')}catch{dis('Copie bloquée : note-le à la main.')}},
 oui:async id=>{const r=await rpc('repondre',{ami:id,oui:true});dis(r.erreur);maj()},non:async id=>{const r=await rpc('repondre',{ami:id,oui:false});dis(r.erreur);maj()},
 retire:async(id,b)=>{if(!b.dataset.sur){b.dataset.sur=1;b.textContent='Confirmer ?';return}const r=await rpc('repondre',{ami:id,oui:false});dis(r.erreur);maj()},
 defie:async(id,b)=>{if(b.disabled)return;b.disabled=true;const q=M.questions(),r=await rpc('duel',{ami:id,questions:q});if(r.erreur){b.disabled=false;return dis(r.erreur)}M.duel(r.id,q,etat?.classement.find(x=>x.id===id)?.nom||'',id)},
 joue:id=>{const d=etat.duels.find(x=>x.id===id);if(d)M.duel(d.id,d.questions,d.nom,d.ami)},
 invite:()=>partage(`Viens me battre à Quiz France. Mon pseudo : ${moi.nom}\n${location.origin+location.pathname}?ami=${encodeURIComponent(moi.nom)}`),
 bravo:async(id,b)=>{b.disabled=true;await rpc('bravo',{fil:+id})},
 sort:async()=>{await sort();if(moi)dis(info);else M.go('moi')}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if('amis'in b.dataset){info='';ajout=false;M.go('amis');maj();return}
 if(b.dataset.el){const[a,x]=b.dataset.el.split(':');actions[a](x,b)}});
document.addEventListener('submit',async e=>{const f=e.target.closest('form[data-f]');if(!f)return;e.preventDefault();const b=f.querySelector('button:not([type=button])'),v=Object.fromEntries(new FormData(f)),k=f.dataset.f;if(b.disabled)return;b.disabled=true;
 const nom=(v.nom||'').trim();let r;
 if(k==='ami'){r=await rpc('ami',{nom});dis(r.erreur||(r.ami?`${r.nom} est maintenant ton ami.`:`Demande envoyée à ${r.nom}.`));if(!r.erreur)await maj()}
 else if(k==='suppr'){r=await rpc('supprimer',{mdp:v.mdp});if(!r.erreur){oublie();M.go('moi')}else dis(r.erreur)}
 else{r=await rpc({creer:'inscrire',entrer:'connecter',oubli:'recuperer'}[k],k==='oubli'?{nom,code:v.code,mdp:v.mdp}:{nom,mdp:v.mdp});if(r.erreur){info=r.erreur;const p=app.querySelector('.info');if(p)p.textContent=info}else await entre(r);if(!r.erreur)dis()}
 b.disabled=false});

// ---- Appels du moteur ----
async function finPartie(Q){ // publie ce qui mérite de l'être, puis envoie les progrès
 const zone=()=>$('#res');if(!moi){if(zone())zone().innerHTML='';return}
 if(Q.x==='duel'){const p=M.S().duels[Q.duel],r=await rpc('finir',{duel:Q.duel,r:p.r.join(''),ms:p.ms});if(zone())zone().innerHTML=r.erreur?'<p>Score envoyé plus tard.</p>':`<div class="ev ${r.lui?['perdu','','',][issue(r)+1]:'att'}"><b>${score(r)}</b></div>`;if(!r.erreur&&r.lui&&issue(r)>0)M.fete()}
 if(Q.x==='defi'&&Q.good!=null&&M.S().defi.r.length===10){await rpc('jour',{jour:Q.jour,r:M.S().defi.r.join('')});await maj();if(zone()&&etat&&etat.classement.length>1){const l=etat.classement.filter(x=>x.defi).sort((a,b)=>pts(b.defi)-pts(a.defi)),m=l.find(x=>x.id===moi.id);if(m)zone().innerHTML=`<p class="pres">${1+l.filter(x=>pts(x.defi)>pts(m.defi)).length} sur ${l.length} entre amis</p>`}}
 for(const[t,n]of Q.ev){if(t==='Région acquise')await rpc('publier',{type:'region',valeur:n});if(t==='Nouveau rang')await rpc('publier',{type:'rang',valeur:n});if(t==='Flamme'){const j=parseInt(n);if(j===3||j&&j%7===0)await rpc('publier',{type:'flamme',valeur:String(j)})}}
 if(Q.record>=5)await rpc('publier',{type:'record',valeur:String(Q.record)});
 await pousse();maj()}
document.addEventListener('visibilitychange',()=>{document.hidden?pousse():maj()});
setInterval(()=>{if(moi&&!document.hidden&&M.vue()!=='play'&&document.activeElement?.tagName!=='INPUT')maj()},30000);
return{vue,nb,compte,finPartie,connecte:()=>!!moi,debut:()=>{if(invit){if(moi)ajout=true;M.go('amis')}if(moi)pousse('force').then(maj)}}};
