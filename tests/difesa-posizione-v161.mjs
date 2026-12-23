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
const {markTarget,uomoDi,chiLasciare,attackTarget,aggiornaDifesa,vogliaEmme}=await import('../src/ia.js');
const {centroAttacco,postoAttacco}=await import('../src/entrate.js');
const {leggiCentro}=await import('../src/centroboa.js');
const {movePlayer}=await import('../src/fisica.js');
const {postoEmme,scaricaEmme,treNonTira,uomoAlTre}=await import('../src/zona-emme.js');
const {POSIZIONE_DIFESA:P,ZONA_EMME:Z,MARCATURA}=await import('../src/taratura.js');

applicaSquadre('ITA','HUN');
// Posti dell'attacco schierato: metri dalla porta e metri dal centro (destra dell'attacco +).
const POSTI={1:[2,5.6],2:[5.5,4.6],3:[7,0],4:[5.5,-4.6],5:[2,-5.6],6:[2.6,0]};
function scena(dir,difesa,palla){
  const [att,dif]=teams;att.dir=dir;dif.dir=-dir;const gx=goalX(att);
  Object.assign(G,{state:'play',time:G.time+50,period:1,clock:180,shot:18,after:null,penalty:null,rigoriFinali:null,arcade:null,possTeam:att,autoplay:true,fermoFallo:null});
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));Object.assign(t,{human:false,contro:null,occupantiAttacco:null,lasciato:null,emmeSu:null,aiutoStato:null,doubleP:null});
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
    // v1.62, Ale: «proprio dietro alla boa, cioè tra la boa e il portiere»; cambia solo spalla con la palla a 2 o 4.
    const dietro=Math.acos(Math.min(1,((s.gx-boa.x)*(d6.x-boa.x)-boa.z*(d6.z-boa.z))/Math.hypot(s.gx-boa.x,boa.z)/dist(d6,boa)))*180/Math.PI;
    assert.ok(dietro<(palla===3?8:35),`fra la boa e il portiere, ${caso}: ${dietro.toFixed(0)}°`);
    if(palla===3)for(const z of [-1.8,1.8]){      // il 3 un po' di lato resta il 3: niente cambio di spalla
      const [x0,z0]=[B.x,B.z];B.z=z;const t=markTarget(d6);B.z=z0;B.x=x0;
      assert.ok(Math.abs(t.z-boa.z)<.12,`resta dritto dietro con la palla al 3, ${caso}: ${(t.z-boa.z).toFixed(2)}`);}
    // Se si trova davanti alla boa le gira intorno senza perdere tempo: 2 m/s, meno di due secondi.
    Object.assign(d6,{x:boa.x-dir*.8,z:boa.z+.1});let giro=0;
    for(;giro<200&&prof(d6)>prof(boa)-.5;giro++){const t=markTarget(d6),l=dist(t,d6)||1,passo=Math.min(l,2/60);d6.x+=(t.x-d6.x)/l*passo;d6.z+=(t.z-d6.z)/l*passo;}
    assert.ok(giro<120,`torna dietro alla boa, ${caso}: ${(giro/60).toFixed(1)} s`);
    for(let i=0;i<120;i++){const t=markTarget(d6),l=dist(t,d6)||1,passo=Math.min(l,2/60);d6.x+=(t.x-d6.x)/l*passo;d6.z+=(t.z-d6.z)/l*passo;}
    // Chi raddoppia davanti «deve sempre guardare la palla»: anche mentre si sposta di lato.
    assert.ok(tre.guarda,'chi raddoppia guarda la palla '+caso);
    {const h=m[3],qui={x:h.x,z:h.z,fx:h.fx,fz:h.fz};Object.assign(h,{x:boa.x-dir*1.2,z:0,fx:dir,fz:0,guardaPalla:true});
      for(let i=0;i<60;i++)movePlayer(h,0,i%40<20?1:-1,false,1/60);
      const c=(h.fx*(B.x-h.x)+h.fz*(B.z-h.z))/Math.hypot(h.fx,h.fz)/dist(h,B);assert.ok(c>.9,`viso alla palla mentre si sposta, ${caso}: ${c.toFixed(2)}`);
      Object.assign(h,{...qui,vx:0,vz:0,guardaPalla:false});}
    // con il raddoppio al suo posto la boa non è servibile; senza raddoppio sì
    Object.assign(m[3],{x:tre.x,z:tre.z});for(const k of [1,2,4,5]){const t=markTarget(m[k]);Object.assign(m[k],{x:t.x,z:t.z});}
    assert.equal(leggiCentro(boa,d6,n[palla]).ricevibile,false,'raddoppiata: non si serve '+caso);
    // chi marca 2 e 4: in mezzo, e segue la palla
    for(const k of [2,4]){const t=markTarget(m[k]),q=quota(t,n[k],n[3]);
      if(palla===k)assert.ok(q<.3&&dist(t,n[k])<1.8,`chiude il suo tiratore, ${k}, ${caso}: ${q.toFixed(2)}`);
      // v1.62 (disegno di Ale, 23/12: «tra 2 e 3 e tra 3 e 4 devono proprio stare in mezzo sulla linea del passaggio»)
      else{const u=n[k],w=n[3],L=dist(u,w),fuori=Math.abs((t.x-u.x)*(w.z-u.z)-(t.z-u.z)*(w.x-u.x))/L;
        assert.ok(fuori<.05,`${k} sta sulla linea del passaggio con il 3, ${caso}: ${fuori.toFixed(2)} m`);
        assert.ok(palla===3||Math.sign(B.z)!==Math.sign(u.z)?Math.abs(q-.5)<.02:q>.3&&q<.5,`${k} sta in mezzo, ${caso}: ${q.toFixed(2)}`);}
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
  // v1.62 (figura di Ale, 23/12): «uno degli uomini più vicini a chi è in possesso di palla lo aggredisce per impedirne il passaggio».
  {const s=scena(dir,3,3),{n,m}=s;for(const k of [2,4]){const t=markTarget(m[k]);Object.assign(m[k],{x:t.x,z:t.z});assert.equal(t.emme,'spola','fermi: si resta in mezzo');}
    Object.assign(n[2],{vx:dir*1.6,vz:0,cut:{tipo:'A',x:s.gx-dir*2.4,z:0}});
    const t=markTarget(m[4]);assert.ok(t.emme==='aggredisce'&&dist(t,n[3])<1.1&&s.prof(t)<s.prof(n[3]),`su un'entrata il più vicino va sul 3: ${t.emme} ${dist(t,n[3]).toFixed(2)}`);
    assert.notEqual(markTarget(m[2]).emme,'aggredisce','chi segue l’entrata non lascia il suo uomo');
    Object.assign(n[2],{vx:0,cut:null});assert.equal(markTarget(m[4]).emme,'aggredisce','non torna indietro all’istante');
    G.time+=Z.aggredisce.tiene+.1;assert.equal(markTarget(m[4]).emme,'spola','finita l’entrata torna in mezzo');
    assert.ok(treNonTira(n[3]),'il 3 libero non tira');}
  // «Accompagnare l'avversario fino a scaricarlo al compagno più vicino, a catena»: il 2 taglia verso il palo e l'1 sale al suo posto.
  {const s=scena(dir,3,3),{n,m,dif,att}=s,l=s.lato,libero=()=>true,qui=(p,d,z)=>Object.assign(p,{x:s.gx-dir*d,z:z*l});
    for(const k of [1,2,3,4,5]){const t=markTarget(m[k]);Object.assign(m[k],{x:t.x,z:t.z});}
    assert.equal(scaricaEmme(dif,n[3],libero),null,'attacco fermo: nessuno scambio');
    const o=att.occupantiAttacco,i=o.indexOf(n[2]),j=o.indexOf(n[1]);[o[i],o[j]]=[o[j],o[i]];
    Object.assign(n[2],{vx:dir*1.6,vz:0,cut:{tipo:'C',x:s.gx-dir*2.3,z:1.7*l}});
    qui(n[2],5.2,4.4);qui(m[2],4.6,3.6);assert.equal(scaricaEmme(dif,n[3],libero),null,'appena partito: lo accompagna');
    qui(n[2],2.6,3.4);qui(m[2],2.9,3.1);qui(n[1],4.2,5.4);
    const c=scaricaEmme(dif,n[3],libero);
    assert.ok(c&&c.a===m[2]&&c.b===m[1]&&c.q===n[2]&&c.u===n[1],'arrivato dal compagno dell’1 glielo scarica e prende chi sale');
    assert.equal(scaricaEmme(dif,n[3],d=>d!==m[1]),null,'chi non è libero (giocatore comandato, appena scambiato) non riceve consegne');}
  // Figura 11a del manuale mandato da Ale: il 4 entra in verticale, chi lo segue lo scarica a chi raddoppia sulla boa e prende il suo posto.
  for(const k of [2,4]){const s=scena(dir,3,3),{n,m,dif}=s,l=s.lato*(k===2?1:-1),libero=()=>true,qui=(p,d,z)=>Object.assign(p,{x:s.gx-dir*d,z:z*l});
    for(const j of [1,2,3,4,5]){const t=markTarget(m[j]);Object.assign(m[j],{x:t.x,z:t.z});}
    Object.assign(n[k],{vx:dir*1.6,vz:0,cut:{tipo:'A',x:s.gx-dir*2.2,z:1.2*l}});
    qui(n[k],4.4,3);qui(m[k],4.9,2.9);assert.notEqual(scaricaEmme(dif,n[3],libero)?.b,m[3],'ancora lontano dalla boa: chi raddoppia non si muove');
    qui(n[k],3.8,1.7);qui(m[k],4.7,2);
    const c=scaricaEmme(dif,n[3],libero);
    assert.ok(c&&c.a===m[k]&&c.b===m[3]&&c.q===n[k]&&c.u===n[3],`il ${k} entra: lo prende chi raddoppia sulla boa`);}
  // Quando il computer la sceglie: chi marca la boa non è di ruolo, ha due falli gravi, o la boa è forte; solo sul finire dell'azione.
  {const s=scena(dir,2,3),{n,m,dif}=s,boa=n[6],scheda=m[6].scheda,vera={...boa.s};Object.assign(boa.s,{frz:60,pot:60});m[6].pf=0;
    m[6].scheda={...scheda,ruolo:6};assert.equal(vogliaEmme(dif,boa),0,'marcatore di ruolo, boa normale: niente M');
    m[6].scheda={...scheda,ruolo:4};const altro=vogliaEmme(dif,boa);m[6].scheda={...scheda,ruolo:6};m[6].pf=2;const falli=vogliaEmme(dif,boa);m[6].pf=0;boa.s.frz=boa.s.pot=95;
    assert.ok(altro>0&&falli>altro&&vogliaEmme(dif,boa)>0,'M con un marcatore adattato, con due falli o contro una boa forte');
    dif.schema=null;m[6].pf=2;const prova=shot=>{G.shot=shot;dif.defPlay=2;dif.emmeT=null;let v=0;for(let i=0;i<400&&dif.defPlay!==3;i++){G.possT=G.time-9-i;aggiornaDifesa(dif,1);v=dif.defPlay;if(v===1)dif.defPlay=2;}return v;};
    assert.notEqual(prova(18),3,'a metà azione la M non si usa');assert.equal(prova(9),3,'sul finire sì');
    m[6].pf=0;m[6].scheda=scheda;Object.assign(boa.s,vera);G.shot=18;}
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
console.log(`PASS posizione in difesa v1.61: ${casi} situazioni; M con la boa coperta davanti e dietro, 2 e 4 in mezzo sulla linea del passaggio che fanno la spola, uscita sul 3 e scarico a catena sulle entrate, ali strette o sul palo; a uomo e in pressing sempre fra l'uomo e la porta, anche da stanchi.`);
