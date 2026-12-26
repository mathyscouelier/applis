// Tous les sons du jeu, fabriqués en direct (aucun fichier audio) : marimba, clochettes et bombe.
// SONS(contexte) prépare la table de mixage et rend un son par nom.
window.SONS=c=>{
 const sortie=c.createDynamicsCompressor(),bus=c.createGain(),salle=c.createConvolver(),env=c.createGain();
 sortie.threshold.value=-14;sortie.ratio.value=5;sortie.attack.value=.003;sortie.release.value=.18;
 const n=Math.floor(c.sampleRate*1.1),echo=c.createBuffer(2,n,c.sampleRate);
 for(let k=0;k<2;k++){const d=echo.getChannelData(k);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3.2}
 salle.buffer=echo;env.gain.value=.16;bus.connect(sortie);bus.connect(env).connect(salle).connect(sortie);const final=c.createGain();final.gain.value=.8;sortie.connect(final).connect(c.destination);
 const bruit=c.createBuffer(1,c.sampleRate*2,c.sampleRate);{const d=bruit.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const T=()=>c.currentTime+.015,hz=m=>440*2**((m-69)/12);
 const volume=(t,v,l,att=.003)=>{const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+l);g.connect(bus);return g};
 const onde=(f,t,l,v,type='sine',vers,att)=>{const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(vers)o.frequency.exponentialRampToValueAtTime(vers,t+l*.8);o.connect(volume(t,v,l,att));o.start(t);o.stop(t+l+.02)};
 const souffle=(t,l,v,type,de,a,q=.8,att)=>{const s=c.createBufferSource(),f=c.createBiquadFilter();s.buffer=bruit;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(de,t);f.frequency.exponentialRampToValueAtTime(a,t+l);s.connect(f).connect(volume(t,v,l,att));s.start(t,Math.random());s.stop(t+l+.02)};
 // Lame de marimba : fondamentale, partiel accordé deux octaves plus haut, petit choc de mailloche
 const lame=(m,t,v=.42,l=.5)=>{const f=hz(m);onde(f,t,l,v);onde(f*4,t,l*.35,v*.28);onde(f*9.2,t,.05,v*.1);souffle(t,.025,v*.3,'bandpass',1800,1400)};
 const cloche=(m,t,v=.16,l=.9)=>{const f=hz(m);onde(f,t,l,v);onde(f*2.76,t,l*.5,v*.35);onde(f*5.4,t,l*.25,v*.15)};
 const GAMME=[60,62,64,67,69,72,74,76,79,81,84]; // pentatonique : toujours juste, monte avec la série
 return{
  touche(){const t=T();onde(420,t,.05,.24,'sine',260);souffle(t,.02,.16,'bandpass',2200,1500)},
  juste(serie=1){const t=T(),i=Math.min(Math.max(serie,1),9)-1;lame(GAMME[i],t);lame(GAMME[i+2],t+.085,.5,.6);if(serie===5||serie===10)[0,4,7,12,16].forEach((x,k)=>cloche(84+x,t+.2+k*.055,.13))},
  or(){const t=T();[72,76,79,84,88,91].forEach((m,k)=>cloche(m+12,t+k*.05,.15));lame(72,t);lame(79,t+.08);souffle(t+.05,.5,.05,'highpass',6000,9000)},
  rate(){const t=T();lame(64,t,.42,.3);onde(hz(58),t+.13,.4,.36,'triangle',hz(50),.02);onde(hz(58)*3,t+.13,.3,.1,'sine',hz(50)*3,.02)},
  fete(){const t=T();[[60,0],[64,.1],[67,.2],[72,.3],[67,.42],[72,.52],[76,.62],[79,.74]].forEach(([m,d])=>lame(m+7,t+d,.4,.55));[[43,0],[48,.3],[43,.52],[48,.74]].forEach(([m,d])=>lame(m+7,t+d,.4,.6));[84,88,91,96].forEach((m,k)=>cloche(m+7,t+.76+k*.05,.12,1.3))},
  tic(vite){const t=T();onde(vite?1500:1150,t,.045,.45,'sine',900);souffle(t,.018,.3,'bandpass',3200,2400)},
  bombe(){const t=T(),b=t+.16;
   souffle(t,.17,.22,'highpass',3500,7000,.7,.02);onde(1500,t,.17,.05,'sine',500); // la mèche
   const sat=c.createWaveShaper(),k=new Float32Array(1024);for(let i=0;i<1024;i++)k[i]=Math.tanh((i/512-1)*3.2);sat.curve=k;
   const gros=c.createGain();gros.gain.value=.55;sat.connect(gros).connect(bus);
   const coup=(f,vers,l,v)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(f,b);o.frequency.exponentialRampToValueAtTime(vers,b+l*.7);g.gain.setValueAtTime(v,b);g.gain.exponentialRampToValueAtTime(.001,b+l);o.connect(g).connect(sat);o.start(b);o.stop(b+l)};
   coup(170,34,1.1,1);coup(320,70,.4,.6); // le coup, avec assez de médiums pour un haut-parleur de téléphone
   souffle(b,.12,.9,'lowpass',9000,1800,.5,.001);souffle(b,1.5,.75,'lowpass',2600,90,.6,.002);souffle(b+.02,.8,.6,'bandpass',1300,260,.7,.01);
   for(let i=0;i<9;i++)souffle(b+.22+Math.random()*.95,.03+Math.random()*.05,.05+Math.random()*.1,'bandpass',700+Math.random()*2400,400,2.5)} // les débris
 }};
