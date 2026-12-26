// Données et carte du jeu des départements : numéro|nom|préfecture, par région
{
const SRC={
"Auvergne-Rhône-Alpes":"01|Ain|Bourg-en-Bresse;03|Allier|Moulins;07|Ardèche|Privas;15|Cantal|Aurillac;26|Drôme|Valence;38|Isère|Grenoble;42|Loire|Saint-Étienne;43|Haute-Loire|Le Puy-en-Velay;63|Puy-de-Dôme|Clermont-Ferrand;69|Rhône|Lyon;73|Savoie|Chambéry;74|Haute-Savoie|Annecy",
"Bourgogne-Franche-Comté":"21|Côte-d'Or|Dijon;25|Doubs|Besançon;39|Jura|Lons-le-Saunier;58|Nièvre|Nevers;70|Haute-Saône|Vesoul;71|Saône-et-Loire|Mâcon;89|Yonne|Auxerre;90|Territoire de Belfort|Belfort",
"Bretagne":"22|Côtes-d'Armor|Saint-Brieuc;29|Finistère|Quimper;35|Ille-et-Vilaine|Rennes;56|Morbihan|Vannes",
"Centre-Val de Loire":"18|Cher|Bourges;28|Eure-et-Loir|Chartres;36|Indre|Châteauroux;37|Indre-et-Loire|Tours;41|Loir-et-Cher|Blois;45|Loiret|Orléans",
"Corse":"2A|Corse-du-Sud|Ajaccio;2B|Haute-Corse|Bastia",
"Grand Est":"08|Ardennes|Charleville-Mézières;10|Aube|Troyes;51|Marne|Châlons-en-Champagne;52|Haute-Marne|Chaumont;54|Meurthe-et-Moselle|Nancy;55|Meuse|Bar-le-Duc;57|Moselle|Metz;67|Bas-Rhin|Strasbourg;68|Haut-Rhin|Colmar;88|Vosges|Épinal",
"Hauts-de-France":"02|Aisne|Laon;59|Nord|Lille;60|Oise|Beauvais;62|Pas-de-Calais|Arras;80|Somme|Amiens",
"Île-de-France":"75|Paris|Paris;77|Seine-et-Marne|Melun;78|Yvelines|Versailles;91|Essonne|Évry-Courcouronnes;92|Hauts-de-Seine|Nanterre;93|Seine-Saint-Denis|Bobigny;94|Val-de-Marne|Créteil;95|Val-d'Oise|Cergy",
"Normandie":"14|Calvados|Caen;27|Eure|Évreux;50|Manche|Saint-Lô;61|Orne|Alençon;76|Seine-Maritime|Rouen",
"Nouvelle-Aquitaine":"16|Charente|Angoulême;17|Charente-Maritime|La Rochelle;19|Corrèze|Tulle;23|Creuse|Guéret;24|Dordogne|Périgueux;33|Gironde|Bordeaux;40|Landes|Mont-de-Marsan;47|Lot-et-Garonne|Agen;64|Pyrénées-Atlantiques|Pau;79|Deux-Sèvres|Niort;86|Vienne|Poitiers;87|Haute-Vienne|Limoges",
"Occitanie":"09|Ariège|Foix;11|Aude|Carcassonne;12|Aveyron|Rodez;30|Gard|Nîmes;31|Haute-Garonne|Toulouse;32|Gers|Auch;34|Hérault|Montpellier;46|Lot|Cahors;48|Lozère|Mende;65|Hautes-Pyrénées|Tarbes;66|Pyrénées-Orientales|Perpignan;81|Tarn|Albi;82|Tarn-et-Garonne|Montauban",
"Pays de la Loire":"44|Loire-Atlantique|Nantes;49|Maine-et-Loire|Angers;53|Mayenne|Laval;72|Sarthe|Le Mans;85|Vendée|La Roche-sur-Yon",
"Provence-Alpes-Côte d'Azur":"04|Alpes-de-Haute-Provence|Digne-les-Bains;05|Hautes-Alpes|Gap;06|Alpes-Maritimes|Nice;13|Bouches-du-Rhône|Marseille;83|Var|Toulon;84|Vaucluse|Avignon",
"Outre-mer":"971|Guadeloupe|Basse-Terre;972|Martinique|Fort-de-France;973|Guyane|Cayenne;974|La Réunion|Saint-Denis;976|Mayotte|Mamoudzou"};
const AL={'95':['Pontoise','Cergy-Pontoise'],'91':['Évry'],'43':['Le Puy'],'51':['Châlons'],'976':['Dzaoudzi']};
const D=[];for(const r in SRC)for(const s of SRC[r].split(';')){const[num,nom,pref]=s.split('|'),om=r==='Outre-mer';D.push({id:num,num,nom,pref,r,reg:om?null:r,loc:!om,alias:{pref:AL[num]||[],nom:num==='90'?['Belfort']:[],reg:{"Provence-Alpes-Côte d'Azur":['PACA'],'Centre-Val de Loire':['Centre'],'Auvergne-Rhône-Alpes':['AURA']}[r]||[]}})}
const ord=d=>d.num==='2A'?20:d.num==='2B'?20.5:+d.num;D.sort((a,b)=>ord(a)-ord(b));D.forEach((d,i)=>d.i=i);
const by=Object.fromEntries(D.map(d=>[d.id,d])),OM=D.filter(d=>!d.loc);
const plaque=d=>`<div class="plaque"><i>F</i><span>${d.nom}</span><b>${d.num}</b></div>`,ville=d=>`<div class="ville">${d.pref}</div>`;
const mots=s=>s.toLowerCase().split(/[-' ]/).filter(x=>x.length>3);

function carte(el,o){
 let vb=null,pin=null;const TOUT=[0,0,613,585];
 const draw=()=>{const c=d=>o.cls(d),p=i=>`<path data-id="${i}" class="${c(by[i])}" d="${CARTE[i]}"/>`,v=vb||TOUT,k=v[2]/613;
  let s=Object.keys(CARTE).map(p).join('')+`<circle cx="62" cy="66" r="62" fill="var(--bg)"/><svg x="6" y="10" width="112" height="112" viewBox="301 131.3 26 26">${['75','92','93','94'].map(p).join('')}</svg><circle class="l" cx="62" cy="66" r="62"/>`;
  if(!o.jeu)s+=OM.map((d,i)=>{const x=4+(i%2)*62,y=390+(i>>1)*46;return `<rect data-id="${d.id}" class="${c(d)}" x="${x}" y="${y}" width="56" height="40" rx="6"/><text x="${x+28}" y="${y+27}">${d.id}</text>`}).join('');
  if(pin)s+=`<circle class="pin" cx="${pin[0]}" cy="${pin[1]}" r="${8*k}" stroke-width="${2.5*k}" pointer-events="none"/>`;
  el.innerHTML=`<svg class="map ${o.pick?'tap':''} ${o.bords&&!o.bords()?'nu':''}" viewBox="${v.join(' ')}" role="img" aria-label="Carte des départements">${s}</svg>${vb&&o.jeu?'<div class="zz"><button data-tout aria-label="Voir toute la carte">−</button></div>':''}`};
 const clic=e=>{if(e.target.closest('[data-tout]')){vb=null;return draw()}if(!o.pick)return;
  const svg=el.querySelector('.map'),r=svg.getBoundingClientRect(),v=vb||TOUT,x=v[0]+(e.clientX-r.left)/r.width*v[2],y=v[1]+(e.clientY-r.top)/r.height*v[3],t=e.target.closest('[data-id]');
  if(o.jeu){pin=t?[x,y]:null;if(t&&!vb&&!t.closest('svg svg'))vb=[Math.max(0,Math.min(368,x-122)),Math.max(0,Math.min(351,y-117)),245,234].map(Math.round)}
  o.pick(t?t.dataset.id:null);draw()};
 el.addEventListener('click',clic);draw();
 if(o.zone&&o.zone!=='Outre-mer'){const b=D.filter(d=>d.r===o.zone).map(d=>el.querySelector(`.map>path[data-id="${d.id}"]`).getBBox()),x0=Math.min(...b.map(q=>q.x)),y0=Math.min(...b.map(q=>q.y)),x1=Math.max(...b.map(q=>q.x+q.width)),y1=Math.max(...b.map(q=>q.y+q.height)),w=Math.max(x1-x0,(y1-y0)*613/585,60)*1.2,h=w*585/613;vb=[(x0+x1-w)/2,(y0+y1-h)/2,w,h].map(n=>+n.toFixed(1));draw()}
 return{paint:draw,vise(){if(o.pick){vb=null}draw()},fin(){el.removeEventListener('click',clic)}}}

window.JEU={cle:'quiz-departements-1',titre:'Quiz France',sous:'Six jeux pour les connaître tous. Choisis le tien.',un:'département',groupe:'reg',defaut:['nom','num','pref'],items:D,carte,
champs:{num:{nom:'Numéro',q:'Quel est son numéro ?',vf:'Son numéro'},nom:{nom:'Département',q:'Quel est ce département ?',vf:'Ce département est',tape:'Tape un département'},pref:{nom:'Préfecture',q:'Quelle est sa préfecture ?',vf:'Sa préfecture',tape:'Tape une préfecture'},reg:{nom:'Région',q:'Dans quelle région est-il ?',vf:'Sa région'},loc:{nom:'Localisation'}},
txt:{loc:'Pose le doigt au bon endroit de la carte',locNiv:['Carte zoomée sur la bonne région','Toute la France, avec les limites','Toute la France, sans aucune limite'],paires:'Associe numéros, noms et préfectures',zone:'Quels départements ?',cherche:'Nom, numéro ou ville',ou:'Où est ce département ?',touche:'Touche un département pour voir sa fiche.'},
montre:(d,k)=>k==='num'?`<div class="num">${d.num}</div>`:k==='nom'?`<div class="plaque"><span>${d.nom}</span></div>`:k==='pref'?ville(d)+'<span class="cap">préfecture</span>':`<div class="nomf">${d.reg}</div>`,
fiche:d=>{const a=D[d.i-1],b=D[d.i+1];return plaque(d)+ville(d)+`<p class="near">${d.r}<br>Dans l'ordre : ${a?a.num+' '+a.nom+', ':''}<b>${d.num} ${d.nom}</b>${b?', '+b.num+' '+b.nom:''}</p>`},
puce:d=>`<b>${d.num}</b>${d.nom}`,cherche:d=>[d.num,d.nom,d.pref,d.r].join(' '),resume:d=>`${d.num}, préfecture ${d.pref}`,court:(d,k)=>d[k],
ligne:d=>`<div><b style="font-size:21px;min-width:38px">${d.num}</b><span>${d.nom}<small>${d.pref}, ${d.r}</small></span></div>`,
indice:(d,k)=>k==='nom'?d.num:d.num+' '+d.nom,
proche:(d,x,k)=>k==='num'?Math.abs(d.i-x.i):(x.r===d.r?0:5)+(mots(d[k]||'').some(m=>mots(x[k]||'').includes(m))?-4:0),
// Reprend les progrès de la première version (n, p, c)
reprise:o=>{if(o.cfg)return o;const sc={};for(const i in o.sc||{}){const s=o.sc[i];sc[i]={num:s.n||0,pref:s.p||0,loc:s.c||0}}return{sc,out:o.out||[],auto:!!o.auto}}};
}
