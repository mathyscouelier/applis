// Mise à jour automatique, application par application.
// Chaque page compare son data-v à SON numéro dans version.json. Une mise à jour d'un jeu ne recharge pas les autres.
// Les données des joueurs (localStorage) ne sont jamais lues ni modifiées ici.
{
const ici=document.documentElement.dataset.v,racine=new URL('.',document.currentScript.src);let occupe=false;
const appli=location.pathname.slice(racine.pathname.length).split('/')[0].replace('index.html','')||'accueil',cle='maj-'+appli;
const verifie=async()=>{
 if(occupe||document.hidden||document.getElementById('play'))return; // jamais en pleine partie
 occupe=true;
 try{
  const v=(await(await fetch(new URL('version.json',racine),{cache:'no-store'})).json()).applis?.[appli];
  if(v&&v!==ici&&sessionStorage.getItem(cle)!==v){sessionStorage.setItem(cle,v);await fetch(location.pathname,{cache:'reload'});if(!document.getElementById('play'))location.reload()}
 }catch{}
 occupe=false};
verifie();document.addEventListener('visibilitychange',verifie);setInterval(verifie,300000);
}
