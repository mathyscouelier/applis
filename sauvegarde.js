// Sauvegarde : copie toutes les données des applis en un texte à coller ailleurs, puis à remettre.
// S'ouvre depuis tout bouton [data-sauve].
{
const CLES={'quiz-departements-1':'Quiz France','quiz-monde-1':'Quiz Monde','imposteur-1':'Imposteur'};
const flux=async(b,f)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(f)).arrayBuffer());
const b64=u=>{let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s)},deb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function ecrire(){const d={};for(const k in CLES){const v=localStorage.getItem(k);if(v)d[k]=JSON.parse(v)}
 const t=new TextEncoder().encode(JSON.stringify({date:new Date().toISOString(),d}));
 return self.CompressionStream?'QUIZ-G:'+b64(await flux(t,new CompressionStream('gzip'))):'QUIZ-J:'+b64(t)}
async function lire(txt){const m=txt.replace(/\s+/g,'').match(/QUIZ-([GJ]):([A-Za-z0-9+/]+=*)/);if(!m)throw 0;
 let u=deb64(m[2]);if(m[1]==='G')u=await flux(u,new DecompressionStream('gzip'));const o=JSON.parse(new TextDecoder().decode(u)),d={};
 for(const k in CLES)if(o.d[k]&&typeof o.d[k]==='object')d[k]=o.d[k];if(!Object.keys(d).length)throw 0;return{date:new Date(o.date),d}}
const box=document.createElement('dialog');box.id='sauve';box.setAttribute('aria-label','Sauvegarde');
const css=document.createElement('style');css.textContent='#sauve{border:0;border-radius:16px;background:var(--bg);color:var(--ink);padding:20px;width:min(520px,calc(100vw - 24px));max-height:88vh;overflow:auto}#sauve::backdrop{background:rgba(0,0,0,.55)}#sauve section{display:grid;gap:10px;margin:18px 0}#sauve p{font-size:15.5px}#sauve textarea{width:100%;height:84px;font:14px/1.35 monospace;border:2px solid var(--line);border-radius:10px;background:var(--bg);color:inherit;padding:8px;resize:vertical}#sauve button{font:inherit;font-weight:700;min-height:48px;border:0;border-radius:10px;background:var(--card);color:inherit;padding:8px 16px}#sauve .p{background:#2459d6;color:#fff}#sauve .m{font-weight:700}';
document.head.append(css);document.body.append(box);
const $=i=>box.querySelector('#'+i);let pret=null;
async function ouvre(){
 pret=null;box.innerHTML=`<h2>Mes données</h2>
 <section><h3 style="margin:0">Sauvegarder</h3><p>Copie ce texte et garde-le dans tes notes. Il contient les progrès et réglages de tous les jeux.</p><textarea id="s-out" readonly aria-label="Texte de sauvegarde"></textarea><button class="p" id="s-copie">Copier ma sauvegarde</button><p class="m" id="s-m1" aria-live="polite"></p></section>
 <section><h3 style="margin:0">Récupérer</h3><p>Colle ici le texte gardé dans tes notes.</p><textarea id="s-in" aria-label="Sauvegarde à récupérer" placeholder="QUIZ-…"></textarea><button id="s-colle">Coller</button><p class="m" id="s-m2" aria-live="polite"></p><button class="p" id="s-ok" hidden>Remplacer mes données actuelles</button></section>
 <button id="s-fin">Fermer</button>`;
 box.showModal();
 try{$('s-out').value=await ecrire()}catch{$('s-m1').textContent='Sauvegarde impossible sur ce navigateur.'}}
async function verifie(){const t=$('s-in').value;pret=null;$('s-ok').hidden=true;$('s-m2').textContent='';if(!t.trim())return;
 try{const o=await lire(t);if(t!==$('s-in').value)return;pret=o;$('s-m2').textContent=`Sauvegarde du ${o.date.toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short'})} : ${Object.keys(o.d).map(k=>CLES[k]).join(', ')}.`;$('s-ok').hidden=false}
 catch{$('s-m2').textContent='Texte incomplet ou incorrect. Recopie toute la sauvegarde.'}}
document.addEventListener('click',e=>{if(e.target.closest('[data-sauve]'))ouvre()});
box.addEventListener('input',e=>{if(e.target.id==='s-in')verifie()});
box.addEventListener('click',async e=>{const i=e.target.id;
 if(i==='s-fin')box.close();
 if(i==='s-copie'){const o=$('s-out');try{await navigator.clipboard.writeText(o.value);$('s-m1').textContent='Copié. Colle-le maintenant dans tes notes.'}catch{o.focus();o.select();$('s-m1').textContent='Copie bloquée : le texte est sélectionné, choisis « Copier ».'}}
 if(i==='s-colle'){try{$('s-in').value=await navigator.clipboard.readText();verifie()}catch{$('s-in').focus();$('s-m2').textContent='Appuie longtemps dans la case, puis choisis « Coller ».'}}
 if(i==='s-ok'&&pret){try{for(const k in pret.d)localStorage.setItem(k,JSON.stringify(pret.d[k]));$('s-m2').textContent='Données récupérées.';setTimeout(()=>location.reload(),600)}catch{$('s-m2').textContent='Enregistrement impossible sur ce navigateur.'}}});
}
