// Sauvegarde propre à Imposteur : ne lit et n'écrit que les données d'Imposteur.
// Accepte aussi une sauvegarde complète : seule la partie Imposteur est reprise.
{
const CLE='imposteur-1';
const flux=async(b,f)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(f)).arrayBuffer());
const b64=u=>{let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s)},deb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function ecrire(){const v=localStorage.getItem(CLE),t=new TextEncoder().encode(JSON.stringify({date:new Date().toISOString(),d:v?{[CLE]:JSON.parse(v)}:{}}));
 return self.CompressionStream?'QUIZ-G:'+b64(await flux(t,new CompressionStream('gzip'))):'QUIZ-J:'+b64(t)}
async function lire(txt){const m=txt.replace(/\s+/g,'').match(/QUIZ-([GJ]):([A-Za-z0-9+/]+=*)/);if(!m)throw 0;
 let u=deb64(m[2]);if(m[1]==='G')u=await flux(u,new DecompressionStream('gzip'));const o=JSON.parse(new TextDecoder().decode(u)),v=o.d[CLE];
 return{date:new Date(o.date),v:v&&typeof v==='object'&&Array.isArray(v.j)?v:null}}
const box=document.createElement('dialog');box.id='sauve';box.setAttribute('aria-label','Sauvegarde');document.body.append(box);
const $=i=>box.querySelector('#'+i);let pret=null;
async function ouvre(){pret=null;box.innerHTML=`<h2>Données d'Imposteur</h2>
 <section><h3>Sauvegarder</h3><p>Joueurs, scores, réglages et cartes perso d'Imposteur. Les autres jeux ne sont pas dedans.</p><textarea id="s-out" readonly aria-label="Texte de sauvegarde"></textarea><button class="p" id="s-copie">Copier ma sauvegarde</button><p class="m" id="s-m1" aria-live="polite"></p></section>
 <section><h3>Récupérer</h3><p>Colle ici le texte gardé dans tes notes. Seul Imposteur sera remplacé.</p><textarea id="s-in" aria-label="Sauvegarde à récupérer" placeholder="QUIZ-…"></textarea><button id="s-colle">Coller</button><p class="m" id="s-m2" aria-live="polite"></p><button class="p" id="s-ok" hidden>Remplacer les données d'Imposteur</button></section><button id="s-fin">Fermer</button>`;
 box.showModal();try{$('s-out').value=await ecrire()}catch{$('s-m1').textContent='Sauvegarde impossible sur ce navigateur.'}}
async function verifie(){const t=$('s-in').value;pret=null;$('s-ok').hidden=true;$('s-m2').textContent='';if(!t.trim())return;
 try{const o=await lire(t);if(t!==$('s-in').value)return;if(!o.v){$('s-m2').textContent='Cette sauvegarde ne contient rien pour Imposteur.';return}pret=o.v;$('s-m2').textContent=`Sauvegarde du ${o.date.toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short'})}.`;$('s-ok').hidden=false}
 catch{$('s-m2').textContent='Texte incomplet ou incorrect. Recopie toute la sauvegarde.'}}
document.addEventListener('click',e=>{if(e.target.closest('[data-sauve]'))ouvre()});
box.addEventListener('input',e=>{if(e.target.id==='s-in')verifie()});
box.addEventListener('click',async e=>{const i=e.target.id;
 if(i==='s-fin')box.close();
 if(i==='s-copie'){const o=$('s-out');try{await navigator.clipboard.writeText(o.value);$('s-m1').textContent='Copié. Colle-le maintenant dans tes notes.'}catch{o.focus();o.select();$('s-m1').textContent='Copie bloquée : le texte est sélectionné, choisis « Copier ».'}}
 if(i==='s-colle'){try{$('s-in').value=await navigator.clipboard.readText();verifie()}catch{$('s-in').focus();$('s-m2').textContent='Appuie longtemps dans la case, puis choisis « Coller ».'}}
 if(i==='s-ok'&&pret){try{localStorage.setItem(CLE,JSON.stringify(pret));$('s-m2').textContent='Données récupérées.';setTimeout(()=>location.reload(),600)}catch{$('s-m2').textContent='Enregistrement impossible sur ce navigateur.'}}});
}
