// Mise à jour automatique : compare la version de la page à version.json, puis recharge si besoin.
// À chaque modification : augmenter version.json et data-v dans les trois index.html (outil : outils/version.sh).
{
const ici=document.documentElement.dataset.v,racine=new URL('.',document.currentScript.src);let occupe=false;
const verifie=async()=>{
 if(occupe||document.hidden||document.getElementById('play'))return; // jamais en pleine partie
 occupe=true;
 try{
  const {v}=await(await fetch(new URL('version.json',racine),{cache:'no-store'})).json();
  if(v&&v!==ici&&sessionStorage.getItem('maj')!==v){sessionStorage.setItem('maj',v);await fetch(location.pathname,{cache:'reload'});if(!document.getElementById('play'))location.reload()}
 }catch{}
 occupe=false};
verifie();document.addEventListener('visibilitychange',verifie);setInterval(verifie,300000);
}
