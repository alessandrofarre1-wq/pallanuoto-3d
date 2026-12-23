// v1.61 (Ale: «alcuni giocatori in difesa, soprattutto quando sono stanchi, non guadagnano la posizione … deve stare sempre tra
// l'attaccante e la porta, fatta eccezione del marcatore di boa che deve sempre anticipare»; «nella zona M il difensore di boa para il
// tiro incrociato e sta dietro la boa. Il difensore che marcava la posizione 3 arretra e si mette di fronte alla boa per il raddoppio. I
// giocatori che difendevano su 2 e su 4 si mettono in mezzo … facendo la spola sul giro palla»). Moduli veri del gioco, senza browser.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=7;window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,game:G,teams,setCtrl,goalX}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema,numeroPosizione}=await import('../src/schemi.js');
const {giveBall}=await import('../src/regole.js');
const {markTarget,uomoDi,chiLasciare,attackTarget}=await import('../src/ia.js');
const {centroAttacco,postoAttacco}=await import('../src/entrate.js');
const {leggiCentro}=await import('../src/centroboa.js');
const {postoEmme,uomoAlTre}=await import('../src/zona-emme.js');
const {POSIZIONE_DIFESA:P,ZONA_EMME:Z,MARCATURA}=await import('../src/taratura.js');

applicaSquadre('ITA','HUN');
// Posti dell'attacco schierato: metri dalla porta e metri dal centro (destra dell'attacco +).
const POSTI={1:[2,5.6],2:[5.5,4.6],3:[7,0],4:[5.5,-4.6],5:[2,-5.6],6:[2.6,0]};
function scena(dir,difesa,palla){
  const [att,dif]=teams;att.dir=dir;dif.dir=-dir;const gx=goalX(att);
  Object.assign(G,{state:'play',time:G.time+50,period:1,clock:180,shot:18,after:null,penalty:null,rigoriFinali:null,arcade:null,possTeam:att,autoplay:true,fermoFallo:null});
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));Object.assign(t,{human:false,contro:null,occupantiAttacco:null,lasciato:null,aiutoStato:null,doubleP:null});
    for(const q of t.players)Object.assign(q,{x:-9*dir,z:t===att?8:-8,vx:0,vz:0,fx:t.dir,fz:0,oriz:0,stamina:1,excluded:false,uscendo:false,stunUntil:0,cut:null,charging:false,act:null,freeThrow:false,
      fakedUntil:0,fuoriPosto:null,fuoriPostoDa:undefined,girata:null});}
  dif.defPlay=difesa;
  const n={},lato=Math.sign(attackTarget(att.players.find(q=>!q.isGK&&numeroPosizione(postoAttacco(q))===2)).z)||1;
  for(const q of att.players)if(!q.isGK){const k=numeroPosizione(postoAttacco(q));n[k]=q;Object.assign(q,{x:gx-dir*POSTI[k][0],z:POSTI[k][1]*lato});}
  giveBall(n[palla]);setCtrl(null);Object.assign(B,{state:'held',holder:n[palla],x:n[palla].x,z:n[palla].z,y:.3,holdTime:.5});
  for(const d of dif.players)if(!d.isGK){const u=uomoDi(d);Object.assign(d,{x:u.x+dir*.8,z:u.z*.95,lagX:u.x,lagZ:u.z});}
  const m={};for(const k in n)m[k]=dif.players.find(d=>!d.isGK&&uomoDi(d)===n[k]);
  if(difesa===1||difesa===3)dif.lasciato=chiLasciare(dif);
  const prof=p=>(gx-p.x)*dir,quota=(p,a,b)=>((p.x-a.x)*(b.x-a.x)+(p.z-a.z)*(b.z-a.z))/((b.x-a.x)**2+(b.z-a.z)**2);
  // coseno fra la linea uomo-porta e la linea uomo-punto: 1 = esattamente fra l'uomo e la porta
  const fra=(u,p)=>{const gz=-u.z,g=Math.hypot(gx-u.x,gz),l=Math.hypot(p.x-u.x,p.z-u.z)||1;return((gx-u.x)*(p.x-u.x)+gz*(p.z-u.z))/g/l;};
  return {att,dif,gx,n,m,prof,quota,fra,lato};
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let casi=0;
for(const dir of [1,-1]){
  // ZONA A M, con la palla a ognuno dei cinque esterni.
  for(const palla of [1,2,3,4,5]){
    const s=scena(dir,3,palla),{n,m,prof,quota}=s,caso=`palla al ${palla}, verso ${dir}`,boa=n[6];
    assert.equal(centroAttacco(s.att),boa);assert.equal(uomoAlTre(s.att),n[3]);assert.equal(s.dif.lasciato,n[3],'la M lascia il 3 '+caso);
    // chi marcava il 3: davanti alla boa, sulla linea del passaggio
    const tre=markTarget(m[3]),verso=((tre.x-boa.x)*(B.x-boa.x)+(tre.z-boa.z)*(B.z-boa.z))/dist(tre,boa)/dist(B,boa);
    assert.ok(tre.emme==='davanti'&&dist(tre,boa)<1.4&&dist(tre,boa)>.7&&verso>.85,`il 3 raddoppia davanti alla boa, ${caso}: ${dist(tre,boa).toFixed(2)} m, ${verso.toFixed(2)}`);
    // chi marca la boa: arriva dietro di lei, dalla parte del palo lontano dalla palla
    const d6=m[6];Object.assign(d6,{x:boa.x-dir*.3,z:boa.z+(Math.sign(B.z)||1)*.9});
    for(let i=0;i<80;i++){const t=markTarget(d6),l=dist(t,d6)||1,passo=Math.min(l,.05);d6.x+=(t.x-d6.x)/l*passo;d6.z+=(t.z-d6.z)/l*passo;d6.lagX=boa.x;d6.lagZ=boa.z;
      assert.ok(dist(d6,boa)>.55,'gira intorno alla boa senza attraversarla '+caso);}
    assert.ok(prof(d6)<prof(boa)-.5,`chi marca la boa sta dietro, ${caso}: ${prof(d6).toFixed(2)}`);
    if(palla!==3)assert.ok((d6.z-boa.z)*B.z<0,'para il tiro incrociato '+caso);
    // con il raddoppio al suo posto la boa non è servibile; senza raddoppio sì
    Object.assign(m[3],{x:tre.x,z:tre.z});for(const k of [1,2,4,5]){const t=markTarget(m[k]);Object.assign(m[k],{x:t.x,z:t.z});}
    assert.equal(leggiCentro(boa,d6,n[palla]).ricevibile,false,'raddoppiata: non si serve '+caso);
    // chi marca 2 e 4: in mezzo, e segue la palla
    for(const k of [2,4]){const t=markTarget(m[k]),q=quota(t,n[k],n[3]);
      if(palla===k)assert.ok(q<.3&&dist(t,n[k])<1.8,`chiude il suo tiratore, ${k}, ${caso}: ${q.toFixed(2)}`);
      else assert.ok(q>.2&&q<.75,`${k} sta in mezzo, ${caso}: ${q.toFixed(2)}`);
      assert.ok(prof(t)>=2.6,'non finisce sulla linea dei due metri '+caso);}
    // chi marca 1 e 5: stretto
    for(const k of [1,5]){const t=markTarget(m[k]);assert.ok(dist(t,n[k])<2.4&&s.fra(n[k],t)>.5,`${k} stretto sul suo uomo, ${caso}: ${dist(t,n[k]).toFixed(2)}`);}
    casi++;
  }
  // La spola: chi marca il 2 si sposta verso il 3 quando la palla ci va, e torna quando torna al 2.
  {const q=palla=>{const s=scena(dir,3,palla);return s.quota(markTarget(s.m[2]),s.n[2],s.n[3]);};
    assert.ok(q(3)>q(2)+.25&&q(4)>q(2)+.25,'fa la spola: '+[q(2),q(3),q(4)].map(v=>v.toFixed(2)));}
  // L'ala lontana dalla porta è meno pericolosa: il suo marcatore scende ad aiutare sul palo.
  {const s=scena(dir,3,4),{n,m}=s,vicino=dist(markTarget(m[1]),n[1]);Object.assign(n[1],{x:s.gx-dir*6.5,z:6.5*s.lato});Object.assign(m[1],{lagX:n[1].x,lagZ:n[1].z});
    const lontano=dist(markTarget(m[1]),n[1]);assert.ok(lontano>vicino+1,`aiuta sul palo: ${vicino.toFixed(2)} → ${lontano.toFixed(2)}`);}
  // Chi entra si marca a uomo anche nella M.
  {const s=scena(dir,3,3);Object.assign(s.n[2],{vx:dir*1.6,vz:0,cut:{tipo:'A',x:s.gx-dir*2.4,z:0}});assert.equal(postoEmme(s.m[2],s.n[2],s.n[3]),null,'un taglio si segue');}

  // PRESSING E UOMO: il posto è fra l'uomo e la porta, fresco o stanco.
  for(const difesa of [2,0])for(const stamina of [1,.25])for(const k of [1,2,3,4,5]){
    const s=scena(dir,difesa,3),d=s.m[k],u=s.n[k];d.stamina=stamina;
    const t=markTarget(d),caso=`difesa ${difesa}, energia ${stamina}, uomo ${k}, verso ${dir}`;
    assert.ok(s.fra(u,t)>.8,'fra l’uomo e la porta, '+caso+': '+s.fra(u,t).toFixed(2));
    // Superato: dopo un attimo nuota davanti al suo uomo, mai alle sue spalle.
    const ux=(s.gx-u.x)/Math.hypot(s.gx-u.x,u.z),uz=-u.z/Math.hypot(s.gx-u.x,u.z);
    Object.assign(d,{x:u.x-ux*.9+uz*.3,z:u.z-uz*.9-ux*.3});
    markTarget(d);G.time+=P.reazione+.05;const r=markTarget(d);
    assert.ok(r.nuota&&r.deciso&&s.fra(u,r)>.9&&dist(u,r)<=Math.max(P.taglio,1+P.largo)+.01,'riprende il posto nuotando, '+caso+': '+s.fra(u,r).toFixed(2)+' '+dist(u,r).toFixed(2));
    // Tornato al posto smette.
    Object.assign(d,{x:u.x+ux,z:u.z+uz});assert.ok(!markTarget(d).nuota&&d.fuoriPosto===null,'al suo posto torna calmo, '+caso);casi++;
  }
  // Chi è stanco lascia più spazio di chi è fresco.
  {const gap=stamina=>{const s=scena(dir,2,3);s.m[2].stamina=stamina;return dist(markTarget(s.m[2]),s.n[2]);};
    assert.ok(gap(.25)>gap(1)+.3,'stanco: più spazio '+gap(.25).toFixed(2)+' contro '+gap(1).toFixed(2));}
  // In pressing chi marca la boa anticipa: sta fra lei e la palla.
  {const s=scena(dir,2,2),d=s.m[6],boa=s.n[6];Object.assign(d,{x:boa.x+dir*.9,z:boa.z});
    for(let i=0;i<80;i++){const t=markTarget(d),l=dist(t,d)||1,passo=Math.min(l,.05);d.x+=(t.x-d.x)/l*passo;d.z+=(t.z-d.z)/l*passo;}
    const c=((d.x-boa.x)*(B.x-boa.x)+(d.z-boa.z)*(B.z-boa.z))/dist(d,boa)/dist(B,boa);assert.ok(c>.9,'anticipa la boa '+c.toFixed(2));}
}
assert.ok(Z.spola[0]<Z.spola[1]&&Z.spola[1]<Z.spola[2]&&MARCATURA.porta>0);
console.log(`PASS posizione in difesa v1.61: ${casi} situazioni; M con la boa coperta davanti e dietro, 2 e 4 in mezzo che fanno la spola, ali strette o sul palo; a uomo e in pressing sempre fra l'uomo e la porta, anche da stanchi.`);
