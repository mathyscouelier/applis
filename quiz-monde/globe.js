// Globe 3D dessiné en vectoriel (projection orthographique) : tourne au doigt, zoome au pincement.
function creeGlobe(D){
 const g=d3,by=Object.fromEntries(D.map(d=>[d.id,d])),num=Object.fromEntries(D.map(d=>[d.n,d]));
 const prep=t=>topojson.feature(t,t.objects.countries).features.map(f=>{const c=g.geoCentroid(f);let r=0;const v=a=>typeof a[0]==='number'?(r=Math.max(r,g.geoDistance(c,a))):a.forEach(v);v(f.geometry.coordinates);return{f,c,r,d:num[f.id]}});
 const FIN=prep(MONDE50),GROS=prep(MONDE110),grille=g.geoGraticule10();
 const VUE={Europe:[14,52,2.7],Asie:[85,30,1.45],Afrique:[18,2,1.5],'Amérique du Nord':[-92,34,1.4],'Amérique du Sud':[-60,-20,1.6],'Océanie':[160,-14,1.4]};
 let rot=[-10,-30],zoom=1;
 return function(el,o){
  el.innerHTML='<canvas class="globe" role="img" aria-label="Globe terrestre à faire tourner"></canvas><div class="zz"><button data-z="1.6" aria-label="Zoomer">+</button><button data-z=".625" aria-label="Dézoomer">−</button></div>';
  const cv=el.firstChild,x=cv.getContext('2d'),pr=g.geoOrthographic().clipAngle(90).precision(.4),path=g.geoPath(pr,x);let W=0,dpr=1,pin=null,vol=0,raf=0,bouge=false,mort=false;
  if(o.jeu&&o.pick&&!o.zone)zoom=1;
  const COL={a:'#f1e6c8',q:'#f1e6c8',x:'#8fb3c9',b:'#ffb703',c:'#1fa35b',ok:'#1fa35b',ko:'#e5383b',h:'#ffcf1f'};
  const taille=()=>{dpr=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;cv.width=cv.height=Math.round(W*dpr);plan()};
  const plan=()=>{if(!raf&&!mort)raf=requestAnimationFrame(()=>{raf=0;dessine()})};
  const petit=d=>Math.sqrt(d.a)/6371*pr.scale()<5||d.id==='tv';
  function dessine(){
   if(!W)return;const R=W/2*.95*zoom,C=W/2;pr.scale(R).translate([C,C]).rotate(rot);x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,W);
   const halo=x.createRadialGradient(C,C,R*.97,C,C,R*1.06);halo.addColorStop(0,'rgba(74,150,235,.55)');halo.addColorStop(1,'rgba(74,150,235,0)');x.fillStyle=halo;x.fillRect(0,0,W,W);
   const mer=x.createRadialGradient(C-R*.35,C-R*.4,R*.1,C,C,R);mer.addColorStop(0,'#3f97e6');mer.addColorStop(1,'#135299');x.fillStyle=mer;x.beginPath();x.arc(C,C,R,0,7);x.fill();
   x.beginPath();path(grille);x.strokeStyle='rgba(255,255,255,.14)';x.lineWidth=.7;x.stroke();
   const centre=[-rot[0],-rot[1]],vue=R>W*.71?Math.asin(W*.71/R):Math.PI/2,bords=!o.bords||o.bords();
   const L=bouge&&zoom<2.5?GROS:FIN;x.lineJoin='round';
   for(const f of L){if(g.geoDistance(centre,f.c)>vue+f.r)continue;const k=f.d?o.cls(f.d):'q';x.beginPath();path(f.f);x.fillStyle=f.d?COL[k]:(k==='x'?COL.x:'#d9cfb4');if(!bords&&!f.d)x.fillStyle=COL.q;x.fill();x.strokeStyle=bords?'rgba(40,50,70,.55)':x.fillStyle;x.lineWidth=bords?.6:.8;x.stroke()}
   for(const d of D){if(!petit(d)||g.geoDistance(centre,d.ll)>Math.min(1.5,vue))continue;const p=pr(d.ll),k=o.cls(d),fort=k==='h'||k==='ok'||k==='ko';x.beginPath();x.arc(p[0],p[1],fort?6.5:3.4,0,7);x.fillStyle=COL[k];x.fill();x.lineWidth=fort?2:1;x.strokeStyle='#1b2740';x.stroke()}
   const om=x.createRadialGradient(C-R*.3,C-R*.35,R*.45,C,C,R);om.addColorStop(0,'rgba(5,15,45,0)');om.addColorStop(1,'rgba(5,15,45,.42)');x.fillStyle=om;x.beginPath();x.arc(C,C,R,0,7);x.fill();
   if(pin&&g.geoDistance(centre,pin)<1.5){const p=pr(pin);x.beginPath();x.moveTo(p[0],p[1]);x.bezierCurveTo(p[0]-4,p[1]-12,p[0]-11,p[1]-15,p[0]-11,p[1]-23);x.arc(p[0],p[1]-23,11,Math.PI,0);x.bezierCurveTo(p[0]+11,p[1]-15,p[0]+4,p[1]-12,p[0],p[1]);x.fillStyle='#e5383b';x.fill();x.strokeStyle='#fff';x.lineWidth=2;x.stroke();x.beginPath();x.arc(p[0],p[1]-23,3.6,0,7);x.fillStyle='#fff';x.fill()}}
  function vole(c,z){cancelAnimationFrame(vol);const de=[-rot[0],-rot[1]],z0=zoom,t0=performance.now(),i=g.geoInterpolate(de,c),dur=matchMedia('(prefers-reduced-motion:reduce)').matches?1:650;
   const pas=t=>{const k=Math.min(1,(t-t0)/dur),e=k<.5?2*k*k:1-2*(1-k)*(1-k),p=i(e);rot=[-p[0],-p[1]];zoom=z0+(z-z0)*e;bouge=k<1;dessine();if(k<1&&!mort)vol=requestAnimationFrame(pas)};vol=requestAnimationFrame(pas)}
  const serre=z=>Math.max(1,Math.min(16,z));
  function touche(px,py){const R=pr.scale(),C=W/2;if(Math.hypot(px-C,py-C)>R)return;const ll=pr.invert([px,py]);pin=ll;
   let m=null,md=22;for(const d of D){if(!petit(d)||g.geoDistance([-rot[0],-rot[1]],d.ll)>1.5)continue;const p=pr(d.ll),q=Math.hypot(p[0]-px,p[1]-py);if(q<md){md=q;m=d}}
   const s=FIN.find(f=>g.geoDistance(f.c,ll)<=f.r+.01&&g.geoContains(f.f,ll));
   const r=m&&(md<9||!s?.d)?m:s?.d;if(!o.jeu)pin=null;o.pick(r?r.id:null);plan()}
  // gestes
  const P=new Map();let d0=0,z0=1,dep=0;
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);cancelAnimationFrame(vol);P.set(e.pointerId,[e.offsetX,e.offsetY]);if(P.size===1)dep=0;else{const[a,b]=[...P.values()];d0=Math.hypot(a[0]-b[0],a[1]-b[1]);z0=zoom;dep=99}});
  cv.addEventListener('pointermove',e=>{const a=P.get(e.pointerId);if(!a)return;const dx=e.offsetX-a[0],dy=e.offsetY-a[1];if(P.size===1){dep+=Math.hypot(dx,dy);if(dep<7)return;const k=57.3/pr.scale();rot=[rot[0]+dx*k/Math.max(.35,Math.cos(rot[1]/57.3)),Math.max(-89,Math.min(89,rot[1]-dy*k))];bouge=true}
   P.set(e.pointerId,[e.offsetX,e.offsetY]);if(P.size===2){const[p,q]=[...P.values()];zoom=serre(z0*Math.hypot(p[0]-q[0],p[1]-q[1])/(d0||1));bouge=true}plan()});
  const leve=e=>{if(!P.delete(e.pointerId))return;if(!P.size){bouge=false;if(e.type==='pointerup'&&dep<7&&o.pick)touche(e.offsetX,e.offsetY);plan()}};
  cv.addEventListener('pointerup',leve);cv.addEventListener('pointercancel',leve);
  cv.addEventListener('wheel',e=>{e.preventDefault();zoom=serre(zoom*Math.exp(-e.deltaY*.0015));plan()},{passive:false});
  el.querySelector('.zz').addEventListener('click',e=>{const b=e.target.closest('[data-z]');if(b)vole([-rot[0],-rot[1]],serre(zoom*b.dataset.z))});
  const ro=new ResizeObserver(taille);ro.observe(cv);taille();
  if(o.zone){const v=VUE[o.zone];rot=[-v[0],-v[1]];zoom=v[2];plan()}
  return{paint:plan,vise(id,doux){const d=by[id],z=Math.max(1,Math.min(6,1900/Math.sqrt(d.a+60000)));vole(d.ll,doux?Math.min(z,2):z)},
   ecart(id){if(!pin)return'';const k=g.geoDistance(pin,by[id].ll)*6371;return `à environ ${(Math.round(k/50)*50||50).toLocaleString('fr-FR')} km`},
   fin(){mort=true;ro.disconnect();cancelAnimationFrame(vol);cancelAnimationFrame(raf)}}}}
