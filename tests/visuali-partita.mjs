import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
globalThis.window={};
const {creaRegiaPartita,inquadraPartita,preferenzeCamera,TV_FERMA}=await import('../src/grafica/visuali-partita.js');

const {liberaFasciaTouch}=await import('../src/grafica/fascia-touch.js');
const camera=new PerspectiveCamera();
const dt=1/60;
let proiezioni=0;
function squadra(idx){
  const dir=idx?-1:1;
  return {idx,dir,players:Array.from({length:7},(_,i)=>({isGK:i===0,excluded:false,x:dir*[-12,10.3,10.6,10.8,7.3,7.2,5.4][i],z:dir*[0,1.2,6.6,-6.2,4.7,-4.8,0][i]}))};
}
function stato(aspect){
  const teams=[squadra(0),squadra(1)];
  return {teams,aspect,dt,game:{state:'play',time:8,possT:2,possTeam:teams[0],timer:0},ball:{x:7,y:.3,z:4,state:'held'}};
}
function proietta(q,aspect,x,y,z){
  camera.aspect=aspect; camera.fov=q.fov;camera.updateProjectionMatrix();
  camera.position.fromArray(q.pos); camera.lookAt(...q.look);camera.updateMatrixWorld();
  return new Vector3(x,y,z).project(camera);
}
function visibile(q,s,x,y,z){
  const p=proietta(q,s.aspect,x,y,z);
  assert.ok(Math.abs(p.x)<.96&&Math.abs(p.y)<.94&&Math.abs(p.z)<1,`${q.fase}: [${x},${y},${z}] → [${p.x},${p.y},${p.z}]`);
  proiezioni++;
}
assert.equal(preferenzeCamera.visuale,'tv');
for(const [w,h] of [[844,390],[667,375],[640,480],[1024,430]]){
  const s=stato(w/h),r=creaRegiaPartita(),{teams,game,ball}=s;
  const qArena=inquadraPartita(r,'arena',s),posArena=qArena.pos.slice();
  for(const t of teams)for(const p of t.players)visibile(qArena,s,p.x,.92,p.z);
  for(const x of [-12.5,12.5])for(const z of [-10,10])for(const y of [-.5,1.35])visibile(qArena,s,x,y,z);
  for(const x of [-12,0,12]){visibile(qArena,s,x,2.1,-13.55);visibile(qArena,s,x,2.2,-18.3);}
  game.possTeam=teams[1]; ball.x=-9;
  assert.deepEqual(inquadraPartita(r,'arena',s).pos,posArena);

  const porta=()=>inquadraPartita(r,'porta',s);
  const asse=q=>Math.sign(q.look[0]-q.pos[0]);
  for(const t of teams){
    game.possTeam=t;ball.x=t.dir*6.86; ball.z=5.1*t.dir;
    for(let i=0;i<180;i++){game.time+=dt;porta();}
    const q=porta(),ferma=q.look[0];
    assert.equal(asse(q),1);
    for(const p of t.players.slice(1))visibile(q,s,p.x,1.35,p.z);
    for(const z of [-1.5,1.5])for(const y of [-.2,.9])visibile(q,s,12.5*t.dir,y,z);
    assert.ok(Math.abs(proietta(q,s.aspect,-12.5*t.dir,.9,0).y)>1,'porta della metà inattiva fuori quadro');
    const diametro=quadro=>Math.abs(proietta(quadro,s.aspect,ball.x,.3,ball.z+.11).x-proietta(quadro,s.aspect,ball.x,.3,ball.z-.11).x)*w/2;
    if(t===teams[0]&&w===844){
      const vecchia={pos:[-26.45121,21.58885,0],look:[-3.3,0,0],fov:40};
      const scala=diametro(q)/diametro(vecchia);
      assert.ok(scala>1.45,`scala palla in attacco ${scala}`);
      console.log(`Proiezione frontale 844×390 all'attacco dai 5,6 m: diametro ${diametro(q).toFixed(2)} px CSS, rapporto ${scala.toFixed(2)}.`);
    }
    for(let i=0;i<40;i++){ball.x=t.dir*(5+i/8);ball.z=Math.cos(i*.16)*6.7;porta();assert.ok(Math.abs(q.look[0]-ferma)<.005);}
    // Intercetto nella stessa metà: la sola maglia del portatore non muove il quadro.
    game.possTeam=teams[1-t.idx]; game.possT=game.time; const prima=q.look[0]; porta();
    assert.ok(Math.abs(q.look[0]-prima)<.005); game.possT=0;
  }
  game.possT=game.time; game.possTeam=teams[0];
  ball.state='flight';ball.kind='pass';ball.vx=20;ball.z=1.6;
  for(const lato of [1,-1]){
    const t=teams[lato===1?0:1];
    game.possTeam=t;game.possT=0;
    ball.x=-9.5*lato;ball.z=-4*lato;ball.vx=20*lato;
    for(let i=0;i<120;i++){game.time+=dt;porta();}
    for(let i=0;i<=57;i++){
      const prima=r.quadro.pos.slice();
      game.time+=dt;ball.x=lato*(-9.5+19*i/57);ball.z=lato*(-4+8*i/57);
      ball.y=.3+1.7*Math.sin(i/57*Math.PI);porta();
      visibile(r.quadro,s,ball.x,ball.y,ball.z); assert.equal(asse(r.quadro),1);
      const passo=Math.hypot(...prima.map((v,j)=>r.quadro.pos[j]-v));
      assert.ok(passo<.65,`carrello sul lancio, ${w} verso ${lato}, frame ${i}, passo ${passo}`);
    }
  }
  // Tiro lungo: al rilascio l'altra porta è ancora lontana. Né la camera né
  // il pallone saltano e quando il tiro arriva si vedono anche i due pali.
  for(const lato of [1,-1]){
    const team=teams[lato===1?0:1];
    game.possTeam=team;ball.state='held';ball.kind=null;ball.x=-4*lato;ball.z=1;
    ball.holder=team.players[2];
    for(let i=0;i<180;i++){game.time+=dt;porta();}
    ball.holder=null;ball.state='flight';ball.kind='shot';ball.vx=19*lato;
    ball.shooter={team,x:ball.x,z:ball.z};
    for(let i=0;i<=55;i++){
      const prima=r.quadro.pos.slice();game.time+=dt;
      ball.x=lato*(-4+16.5*i/55);ball.y=.4+1.6*Math.sin(i/55*Math.PI);
      const q=porta();visibile(q,s,ball.x,ball.y,ball.z);
      const passo=Math.hypot(...prima.map((v,j)=>q.pos[j]-v));
      assert.ok(passo<.65,`tiro lungo, ${w} verso ${lato}, frame ${i}, passo ${passo}`);
      if(i===55)for(const z of [-1.5,1.5])visibile(q,s,12.5*lato,.9,z);
    }
  }
  game.time+=1;
  ball.state='free';ball.kind=null;ball.x=0;ball.y=.2;ball.z=0;game.possTeam=null;
  for(let i=0;i<130;i++){game.time+=dt;porta();}
  assert.ok(Math.abs(r.quadro.look[0])<2,'palla libera a metà campo');
  game.possTeam=teams[0];
  const cam=()=>inquadraPartita(r,'regia',s);
  game.state='countdown';game.timer=3;game.scattando=true; const larga=cam().pos[1];assert.equal(cam().fase,'scatto');
  for(const t of teams)for(const p of t.players)visibile(cam(),s,p.x,1,p.z);
  game.state='play';game.scattando=false; ball.x=8;ball.z=4.5;
  teams[0].contro={fino:game.time+8};assert.equal(cam().fase,'ripartenza');
  for(const [x,z] of [[4,3],[8,-4.5],[10.5,0],[12,.2]])visibile(cam(),s,x,1,z); // 2 contro 1 e portiere
  teams[0].contro=null;
  for(let i=0;i<240;i++){game.time+=dt;cam();}
  const q=cam(); assert.equal(q.fase,'attacco');assert.ok(q.pos[1]<larga,'stringe in attacco schierato');
  const stazionaria=q.look.slice();
  for(let i=0;i<50;i++){
    ball.x=6+i*.05;ball.z=6.9*Math.cos(i*.125);game.time+=dt;cam();
    assert.ok(Math.hypot(q.look[0]-stazionaria[0],q.look[2]-stazionaria[2])<.01);
    for(const p of teams[0].players.slice(1))visibile(q,s,p.x,1,p.z);
  }
  const tiratore=teams[0].players[2];ball.shooter={...tiratore,team:teams[0]};ball.state='flight';ball.kind='shot';
  for(const kind of ['shot','rebound']){
    ball.kind=kind;
    for(let i=0;i<24;i++){
      game.time+=dt;ball.x=10.6+i*.08;ball.y=1+.8*Math.sin(i/24*Math.PI);ball.z=6.6-i*.22;
      cam();assert.equal(q.fase,'tiro');visibile(q,s,ball.x,ball.y,ball.z);visibile(q,s,tiratore.x,1,tiratore.z);
      visibile(q,s,12,1,0);visibile(q,s,12.5,.9,-1.5);
    }
  }
  ball.state='held';ball.kind=null;game.possTeam=teams[1];game.possT=game.time;teams[1].contro={fino:game.time+8};
  game.time+=dt;cam();assert.equal(q.fase,'tiro','ferma il quadro fino all’esito');
  ball.holder=teams[1].players[0];cam();assert.equal(q.fase,'ripartenza','la presa chiude il tiro anche a cronometro fermo');
  const prima=Array.from(q.pos);
  for(let i=0;i<100;i++){
    const precedente=Array.from(q.pos);game.time+=dt;cam();
    assert.equal(r.angolo,0);assert.ok(Math.hypot(...q.pos.map((v,k)=>v-precedente[k]))<.65,`carrello continuo nel recupero: ${w} i=${i} fase=${q.fase} ${precedente} → ${q.pos}`);
  }
  assert.equal(q.fase,'ripartenza');assert.ok(q.pos[1]>prima[1]);

  // Espulsione nel vivo: anche in superiorità, il cambio di asse aspetta
  // un arresto completo. Al time-out la corsa deve terminare prima di giocare.
  game.possTeam=teams[0];teams[1].players[5].excluded=true;
  game.state='stop';game.timer=1.5;game.fermoFallo=[tiratore];
  cam();assert.equal(r.angolo,0);
  game.state='play';cam();assert.equal(r.angolo,0);
  game.state='stop';game.timer=2.6;game.menuTempi={tipo:'timeout'};game.fermoFallo=null;
  for(let i=0;i<90;i++){game.timer-=dt;cam();}
  assert.equal(r.angolo,-Math.PI/2);
  for(const z of [-1.5,1.5])visibile(q,s,12.5,.9,z);
  assert.ok(Math.abs(proietta(q,s.aspect,-12.5,.9,0).y)>1,'anche la regia frontale lascia fuori la metà inattiva');
  game.state='play';game.menuTempi=null;game.possTeam=teams[1];teams[1].players[5].excluded=false;
  for(let i=0;i<60;i++){game.time+=dt;cam();assert.equal(r.angolo,-Math.PI/2);}
  // L'uscita su tiro può lasciare il cronometro immobile anche dopo la presa.
  // Durante il ritorno alla battuta l'asse della regia resta quello già scelto.
  game.state='stop';game.timer=1.4;game.rimessaLaterale={squadra:teams[1],battitore:teams[1].players[3]};
  ball.x=.2;ball.z=10.4;ball.inUscita=true;ball.state='dead';
  r.tiroFino=game.time+.7;
  for(const raccolta of [false,true]){
    game.rimessaLaterale.raccolta=raccolta;ball.inUscita=!raccolta;
    for(let i=0;i<80;i++){const ripresa=cam();assert.equal(ripresa.fase,'ripartenza');assert.equal(r.angolo,-Math.PI/2);visibile(ripresa,s,ball.x,.11,ball.z);}
    // v1.59: la TV ferma scorre di poco verso la palla uscita di lato, che resta nel quadro
    const lato=creaRegiaPartita();let tv;
    for(let i=0;i<150;i++)tv=inquadraPartita(lato,'tv',{...s,altezza:h});
    visibile(tv,s,ball.x,.11,ball.z);
  }
  game.rimessaLaterale=null;game.state='stop';game.timer=1.4;
  for(let i=0;i<75;i++){game.timer-=dt;cam();}
  assert.equal(r.angolo,0);

  game.state='play';const iniziale=inquadraPartita(r,'porta',s).pos.slice();
  teams[0].dir=-1;teams[1].dir=1;assert.deepEqual(inquadraPartita(r,'porta',s).pos,iniziale);
  game.state='countdown';assert.equal(asse(inquadraPartita(r,'porta',s)),-1,'guarda la vasca dal nuovo lato fisico');
  game.possTeam=null;game.scattando=true;
  Object.assign(ball,{state:'free',holder:null,target:null,kind:null,x:0,y:.11,z:0});
  const tvLarga=()=>inquadraPartita(r,'tv',s);
  const linea=structuredClone(tvLarga());
  for(const fondo of [-12.5,12.5])visibile(linea,s,fondo,.8,0);
  game.state='play';
  for(let i=0;i<180;i++){
    game.time+=dt;
    assert.deepEqual(tvLarga(),linea,'dal fischio allo scatto la TV mantiene il campo largo');
  }
  game.scattando=false;game.possT=game.time;game.possTeam=teams[0];
  Object.assign(ball,{state:'held',holder:teams[0].players[1],x:.12,z:-.05});
  assert.deepEqual(tvLarga(),linea,'anche la prima presa è dentro la stessa inquadratura');
}
// La scala si misura sul piano dell’acqua: quanti pixel occupa un metro
// a metà vasca. La formazione e il nome dei due scattisti sono quelli del gioco.
const {formazioneScatto}=await import('../src/scatto-inizio.js');
const {HL,KICK_Z}=await import('../src/costanti.js');
for(const [w,h] of [[667,375],[844,390],[1280,800]]){
  const s=stato(w/h), regia=creaRegiaPartita(), tv=creaRegiaPartita();
  const {game,ball,teams}=s;
  s.altezza=h;
  function metriInPixel(q){
    const a=proietta(q,s.aspect,-.5,.30,0),b=proietta(q,s.aspect,.5,.30,0);
    return Math.hypot((b.x-a.x)*w,(b.y-a.y)*h)/2;
  }
  for(const periodo of [1,2]){
    Object.assign(game,{period:periodo,state:'countdown',timer:3,scattando:true,possTeam:null});
    Object.assign(ball,{state:'free',kind:null,holder:null,x:0,y:.11,z:0});
    for(const t of teams){
      t.dir=(t.idx===0?1:-1)*(periodo===1?1:-1);
      const indiceScattista=periodo===1?2+t.idx:5-t.idx;
      for(const [i,p] of t.players.entries())Object.assign(p,{i,team:t,s:{vel:i===indiceScattista?95:70}});
      t.scattoInizio=formazioneScatto(t,-t.dir*HL,KICK_Z);
      for(const posto of t.scattoInizio.posizioni)Object.assign(posto.p,{x:posto.x,z:posto.z});
    }
    const nuotatori=teams.map(t=>t.scattoInizio.nuotatore);
    const tvLarga=()=>JSON.stringify(inquadraPartita(tv,'tv',s));
    const tvAlVia=tvLarga();
    let scalaLarga;
    for(let i=0;i<180;i++){
      game.timer-=dt;
      scalaLarga=metriInPixel(inquadraPartita(regia,'regia',s));
    }
    for(const t of teams)for(const p of t.players)visibile(regia.quadro,s,p.x,.92,p.z);
    const vincente=teams[w===844?1:0], vincitore=vincente.scattoInizio.nuotatore;
    game.state='play';
    let precedente=scalaLarga;
    // Un fischio può precedere la prima bracciata: la regia aspetta il moto.
    for(let i=0;i<60;i++){
      game.time+=dt;
      assert.ok(metriInPixel(inquadraPartita(regia,'regia',s))<scalaLarga*1.03);
    }
    const campioni=[];
    for(let i=0;i<=300;i++){
      const u=i/300;
      for(const t of teams)for(const posto of t.scattoInizio.posizioni){
        const p=posto.p;
        if(!p.isGK)p.x=posto.x+t.dir*u*(p===t.scattoInizio.nuotatore?(t===vincente?11.97:11.2):5);
      }
      game.time+=dt;
      const q=inquadraPartita(regia,'regia',s), scala=metriInPixel(q);
      assert.equal(tvLarga(),tvAlVia,'la TV fissa conserva campo e asse nello scatto');
      assert.ok(Math.abs((q.pos[0]-q.look[0])/(q.pos[2]-q.look[2]))<.05,'lo zoom conserva il verso dei comandi');
      for(const p of nuotatori)for(const y of [.05,1])visibile(q,s,p.x,y,p.z);
      visibile(q,s,ball.x,ball.y,ball.z);
      assert.ok(scala/precedente<1.035 && scala/precedente>.965,'zoom continuo mentre si nuota');
      if([0,150,240,300].includes(i))campioni.push(scala/scalaLarga);
      precedente=scala;
    }
    assert.ok(campioni[0]<1.05 && campioni[1]>1.12 && campioni[2]>campioni[1] && campioni[3]>1.65,
      `regia ${w}×${h} tempo ${periodo}: scala lungo lo scatto ${campioni.join(', ')}`);
    const allaPresa=precedente;
    Object.assign(ball,{holder:vincitore,state:'held',x:vincitore.x,y:.31,z:vincitore.z});
    Object.assign(game,{scattando:false,possTeam:vincente,possT:game.time});
    assert.equal(tvLarga(),tvAlVia,'la TV fissa contiene anche la prima presa');
    const ricevente=vincente.players[periodo===1?3:2], passaggioRapido=periodo===2;
    ricevente.x=vincitore.x+vincente.dir*2;ricevente.z=vincente.dir*4.5;
    for(let i=0;i<180;i++){
      if(passaggioRapido && i>=10 && i<35){
        const u=(i-10)/25;
        Object.assign(ball,{holder:null,state:'flight',kind:'pass',target:ricevente,
          x:vincitore.x+(ricevente.x-vincitore.x)*u,y:.4+Math.sin(Math.PI*u),z:vincitore.z+(ricevente.z-vincitore.z)*u});
      }
      if(passaggioRapido && i===35)Object.assign(ball,{holder:ricevente,state:'held',kind:null,target:null,x:ricevente.x,y:.34,z:ricevente.z});
      game.time+=dt;
      const q=inquadraPartita(regia,'regia',s),scala=metriInPixel(q);
      visibile(q,s,ball.x,ball.y,ball.z);
      if(passaggioRapido && i===26)assert.ok(scala<allaPresa*.95,'il passaggio anticipa il ritorno al campo largo');
      if(!passaggioRapido && i<16){
        for(const p of nuotatori)visibile(q,s,p.x,1,p.z);
        assert.ok(scala>allaPresa*.90,'la prima presa si legge ancora da vicino');
      }
      assert.ok(scala/precedente<1.06 && scala/precedente>.94,'il ritorno alla partita è progressivo anche sul passaggio');
      precedente=scala;
    }
    assert.ok(precedente<allaPresa*.76,`la ripresa si riapre: ${allaPresa.toFixed(1)} → ${precedente.toFixed(1)} px/m`);
    console.log(`Scatto ${w}×${h} tempo ${periodo}: ${scalaLarga.toFixed(1)} → ${allaPresa.toFixed(1)} → ${precedente.toFixed(1)} px/m.`);
  }
}
// A levetta ferma vanno entrambi. A levetta tenuta indietro uno può invece
// restare sulla propria linea: l’altro continua fino alla palla.
{
  const s=stato(844/390), r=creaRegiaPartita(),{teams,game,ball}=s;
  Object.assign(game,{state:'play',scattando:true,possTeam:null});
  Object.assign(ball,{state:'free',holder:null,x:0,y:.11,z:0});
  const [solo,fermo]=teams.map(t=>{
    const nuotatore=t.players[3];
    Object.assign(nuotatore,{x:-t.dir*(HL-.30),z:0});
    t.scattoInizio={nuotatore};
    return nuotatore;
  });
  const scala=q=>Math.abs(proietta(q,s.aspect,1,.3,0).x-proietta(q,s.aspect,0,.3,0).x);
  const larga=scala(inquadraPartita(r,'regia',s));
  for(let i=0;i<=300;i++){
    game.time+=dt;solo.x=-(HL-.30)*(1-i/300);
    const q=inquadraPartita(r,'regia',s);
    visibile(q,s,solo.x,.9,solo.z);visibile(q,s,ball.x,ball.y,ball.z);
  }
  assert.equal(fermo.x,HL-.30);
  const ingrandimento=scala(r.quadro)/larga;
  assert.ok(ingrandimento>1.45,`anche chi arriva da solo viene seguito da vicino: ${ingrandimento.toFixed(2)}×`);
  console.log(`Scatto con un nuotatore fermo alla linea: ${ingrandimento.toFixed(2)}× sul contendente alla palla.`);
}
// Tre giocatori davanti e due passaggi di fila (ala → appoggio arretrato →
// opposto) nello stesso possesso: la porta attaccata deve restare un riferimento.
for(const [w,h] of [[844,390],[667,375],[640,480],[1024,430]])for(const lato of [1,-1]){
  const s=stato(w/h),r=creaRegiaPartita(),{game,teams,ball}=s;
  s.piccolo=true;
  const att=teams[lato===1?0:1];
  game.possTeam=att;
  const tv=()=>inquadraPartita(r,'tv',{...s,altezza:h});
  const ala=att.players[2],appoggio=att.players[6],opposto=att.players[3];
  appoggio.x=-1.05*lato;appoggio.z=.5;
  Object.assign(ball,{x:ala.x,y:.3,z:ala.z,holder:ala});
  const prima=tv(),posizione=prima.pos.slice();
  assert.equal(prima.fase,'tv');
  const palo=proietta(prima,s.aspect,lato*12.5,.9,1.5);
  for(const [da,a] of [[ala,appoggio],[appoggio,opposto]]){
    ball.state='flight';ball.kind='pass';ball.target=a;ball.holder=null;
    for(let i=0;i<=30;i++){
      const u=i/30;
      game.time+=dt;ball.x=da.x+(a.x-da.x)*u;ball.z=da.z+(a.z-da.z)*u;ball.y=.3+Math.sin(Math.PI*u);
      const q=tv();
      visibile(q,s,ball.x,ball.y,ball.z);visibile(q,s,a.x,1.35,a.z);
      visibile(q,s,lato*12.5,.9,-1.5);
      const ora=proietta(q,s.aspect,lato*12.5,.9,1.5);
      assert.ok(Math.abs(ora.x-palo.x)*w/2<1e-6,'palo immobile nei due passaggi');
      assert.deepEqual(q.pos,posizione,'una vista sola davanti alla porta');
      assert.ok(Math.abs(proietta(q,s.aspect,-lato*12.5,.9,0).x)>1,'porta opposta fuori quadro');
    }
    Object.assign(ball,{state:'held',holder:a,kind:null,target:null});
    assert.deepEqual(tv().pos,posizione);
  }
  for(const modo of ['porta','regia']){
    const regia=creaRegiaPartita();
    Object.assign(ball,{state:'held',x:ala.x,z:ala.z,holder:ala});
    const cameraDiGioco=()=>inquadraPartita(regia,modo,s);
    for(let i=0;i<120;i++){game.time+=dt;cameraDiGioco();}
    Object.assign(ball,{state:'flight',kind:'pass',holder:null,target:appoggio});
    for(let i=0;i<=30;i++){
      const u=i/30;
      game.time+=dt;ball.x=ala.x+(appoggio.x-ala.x)*u;ball.z=ala.z+(appoggio.z-ala.z)*u;
      const q=cameraDiGioco();assert.equal(q.fase,'attacco');visibile(q,s,ball.x,.3,ball.z);
    }
    Object.assign(ball,{state:'held',kind:null,target:null,holder:appoggio});
    assert.equal(cameraDiGioco().fase,'attacco');
  }
  // v1.59 (Ale: «mal di mare»): in attacco la palla che gira, anche oltre metà campo all'indietro, e una palla contesa non muovono la camera.
  for(const contesa of [false,true]){
    if(contesa){game.possTeam=teams[1-att.idx];game.possT=game.time;}
    for(const [x,z] of [[11.8,0],[9,-4],[6,3],[2,0],[-1,1],[-2.4,-2],[4,5.9]]){
      Object.assign(ball,{state:contesa?'free':'held',kind:null,target:null,holder:contesa?null:ala,x:x*lato,z});
      for(let i=0;i<40;i++){game.time+=dt;assert.deepEqual(tv().pos,posizione,`ferma con la palla a ${x},${z}`);}
      visibile(tv(),s,ball.x,.3,ball.z);
    }
  }
  // v1.62 (Ale: «si sposta troppo in ritardo nella transizione») e v1.64 («allarga l'inquadratura e poi restringila»): al recupero il quadro si
  // allarga subito su tutta la vasca, una volta sola; si stringe quando la palla passa la metà campo e davanti alla porta è già fermo.
  const quota=posizione[1],nuovi=teams[1-att.idx],porta=nuovi.players[4];for(const t of teams)for(const p of t.players)p.team=t;
  const palo2=(q,verso)=>Math.abs(proietta(q,s.aspect,verso*12.5,.9,0).x);
  for(const [passo,velocita] of [['a nuoto',2],['lancio',7]]){
    Object.assign(game,{possTeam:att});Object.assign(ball,{state:'held',holder:ala,kind:null,target:null,x:8*lato,y:.4,z:0});
    for(let i=0;i<400;i++){game.time+=dt;tv();}
    assert.ok(Math.hypot(...r.quadro.pos.map((v,k)=>v-posizione[k]))<.03,'davanti alla porta torna la stessa inquadratura');
    Object.assign(game,{possTeam:nuovi,possT:game.time});ball.holder=porta;
    let passoMax=0,partita=null,vista=null,massima=0,stringe=null,ferma=null,inversioni=0,segno=0;
    for(let i=0;i<640;i++){
      if(i>36)ball.x=lato*Math.max(-9,8-(i-36)*dt*velocita);
      const era=r.quadro.pos.slice();game.time+=dt;const q=tv(),dx=q.pos[0]-era[0],dy=q.pos[1]-era[1],avanza=-ball.x*lato;
      visibile(q,s,ball.x,ball.y,ball.z);
      assert.ok(dx*lato<=1e-4,`${passo}: lo spostamento non torna mai indietro`);
      if(Math.abs(dy)>1e-3&&Math.sign(dy)!==segno){segno=Math.sign(dy);inversioni++;}
      passoMax=Math.max(passoMax,Math.hypot(dx,dy,q.pos[2]-era[2]));massima=Math.max(massima,q.pos[1]);
      if(partita===null&&Math.hypot(dx,dy)>.02)partita=i*dt;
      if(vista===null&&palo2(q,-lato)<.98)vista=i*dt;
      if(stringe===null&&dy<-1e-3)stringe=avanza;
      if(ferma===null&&stringe!==null&&Math.hypot(dx,dy)*60<.25)ferma=avanza;
    }
    assert.ok(partita<.25,`${passo}: parte subito dopo il recupero (${partita?.toFixed(2)} s)`);
    assert.ok(vista<(w/h>1.6?1.6:2),`${passo}, ${w}×${h}: la porta d'attacco entra subito nel quadro (1,6 s; 2 s sugli schermi quasi quadrati) (${vista?.toFixed(2)} s)`);
    assert.ok(massima>quota*1.2,`${passo}: in transizione il quadro è più largo (${(massima/quota).toFixed(2)})`);
    assert.equal(inversioni,2,`${passo}: si allarga e si stringe una volta sola`);
    assert.ok(stringe>1&&stringe<2,`${passo}: comincia a stringere appena oltre la metà campo (${stringe?.toFixed(1)} m)`);
    if(velocita===2)assert.ok(ferma<8,`${passo}: ferma prima dei 5 metri (${ferma?.toFixed(1)} m)`);
    assert.ok(Math.abs(r.quadro.pos[0]+posizione[0])<.05&&Math.abs(r.quadro.pos[1]-quota)<.05,'le due inquadrature sono simmetriche');
    assert.ok(passoMax<.3,`${passo}: spostamento morbido, ${passoMax.toFixed(3)} m per fotogramma`);
  }
  // Lancio lungo dal portiere: non si stringe mentre la palla è ancora dietro. Un appoggio all'indietro fino a metà campo non riapre il quadro.
  Object.assign(game,{possTeam:nuovi,possT:game.time-1});
  Object.assign(ball,{state:'held',holder:porta,x:8*lato,z:0});for(let i=0;i<300;i++){game.time+=dt;tv();}
  const larga=r.quadro.pos[1];assert.ok(larga>quota*1.2,'palla riportata nella propria metà: il quadro si riapre');
  Object.assign(ball,{state:'flight',kind:'pass',holder:null,target:{x:-6*lato,z:0}});
  for(let i=0;i<10;i++){ball.x=lato*(8-i*.6);game.time+=dt;assert.ok(Math.abs(tv().pos[1]-larga)<.02,'largo finché la palla vola nella propria metà');}
}
// Sul touch il bordo utile è quello prima delle chiamate e dei pollici.
// Misure in pixel CSS, come i DOMRect letti in partita. Includiamo un Safari basso.
for(const [w,h] of [[844,390],[667,375],[667,320]])for(const lato of [1,-1])for(const modo of ['tv','regia']){
  const s=stato(w/h), regia=creaRegiaPartita(), correzione={arretra:0,abbassa:0};
  const {ball,game,teams}=s, t=teams[lato===1?0:1], ala=t.players[2], altra=t.players[3];
  Object.assign(s,{touch:true,piccolo:true});
  Object.assign(ala,{x:7.05*lato,z:8.7});
  Object.assign(altra,{x:9.3*lato,z:-6});
  Object.assign(ball,{holder:ala,x:ala.x,z:ala.z,y:.32});
  game.possTeam=t;
  const metaChiamate=Math.min(330,w-440)/2;
  const rettangoli=[
    {left:w/2-metaChiamate,right:w/2+metaChiamate,top:h-104},
    {left:18,right:138,top:h-136},
    {left:w-82,right:w-16,top:h-148},
    {left:w-154,right:w-88,top:h-80},
  ];
  const testata=[{left:10,right:Math.min(w*.50,342),bottom:38},{left:w-188,right:w-50,bottom:29}];
  const fascia={larghezza:w,altezza:h,rettangoli,testata};
  function passo(){
    game.time+=dt;
    const q=inquadraPartita(regia,modo,{...s,altezza:h,basso:h-104});
    camera.aspect=s.aspect; camera.fov=q.fov;camera.updateProjectionMatrix();
    camera.position.fromArray(q.pos);camera.lookAt(...q.look);
    if(modo==='regia')liberaFasciaTouch(camera,game,ball,fascia,correzione,dt);
    camera.updateMatrixWorld();
  }
  function schermo(x,y,z){
    const p=new Vector3(x,y,z).project(camera);
    return {x:(1+p.x)*w/2,y:(1-p.y)*h/2};
  }
  function libero(p){
    assert.ok(p.x>8&&p.x<w-8&&p.y>8&&p.y<h-8,'soggetto intero in quadro');
    for(const r of testata)assert.ok(p.x<r.left-2||p.x>r.right+2||p.y>r.bottom+2,`calotte e porta sotto HUD: ${modo} ${w}×${h}, lato ${lato}, punto ${JSON.stringify(p)} e testata ${JSON.stringify(r)}`);
    for(const r of rettangoli)assert.ok(p.x<r.left-3||p.x>r.right+3||p.y<r.top-3,
      `${modo}, ${w}×${h}, lato ${lato}: soggetto ${JSON.stringify(p)} dietro ${JSON.stringify(r)}`);
  }
  for(let i=0;i<150;i++)passo();
  for(const [x,y,z] of [[ball.x,.32,ball.z],[ala.x,-.55,ala.z],[ala.x,1.3,ala.z],
      [altra.x,1.3,altra.z],[12.5*lato,1.1,-1.5],[12.5*lato,1.1,1.5]])libero(schermo(x,y,z));
  if(modo==='tv'){
    const a=schermo(ala.x,.32,ala.z),b=schermo(ala.x+.5,.32,ala.z);
    const metri=Math.hypot(a.x-b.x,a.y-b.y)*2;
    const portaInattiva=schermo(-12.5*lato,.9,0);
    // v1.59: con la palla larghissima il quadro si allarga una volta; l'altra porta può sfiorare il bordo, mai entrare nell'azione
    assert.ok(portaInattiva.x<w*.08||portaInattiva.x>w*.92,`sull’ala l’azione resta sulla porta attaccata: ${portaInattiva.x.toFixed(0)}`);
    const altezzaGiocabile=rettangoli[0].top-testata[0].bottom;
    assert.ok(metri>altezzaGiocabile*.12,`scala dell'ala fra tabellone e schemi: ${metri.toFixed(1)} px/m su ${altezzaGiocabile} px utili`);
  }
  Object.assign(ball,{state:'flight',kind:'pass',holder:null,target:altra});
  for(let i=0;i<=36;i++){
    const u=i/36, precedente=camera.position.clone();
    Object.assign(ball,{x:ala.x+(altra.x-ala.x)*u,y:.32+Math.sin(u*Math.PI)*1.25,z:ala.z+(altra.z-ala.z)*u});
    passo();libero(schermo(ball.x,ball.y,ball.z));
    assert.ok(precedente.distanceTo(camera.position)<.4,'raccordo continuo durante il passaggio');
  }
  Object.assign(ball,{holder:altra,state:'held',kind:null,target:null});
  ala.z=1.5;
  for(const p of t.players)p.z=Math.min(2,Math.max(-3,p.z));
  ball.z=altra.z;
  for(let i=0;i<180;i++)passo();
  assert.ok(correzione.arretra<.01&&correzione.abbassa<.01,'fascia bassa vuota, nessun arretramento per i comandi');
}
// A metà vasca si legge il portatore. In avvicinamento la direzione sullo
// schermo di mezzo metro lungo il palo resta riconoscibile anche alla boa.
const {inseguiTV}=await import('../src/grafica/inquadratura-arbitro.js');
for(const [w,h] of [[844,390],[667,375]])for(const lato of [1,-1]){
  const s=stato(w/h), regia=creaRegiaPartita(),{ball,game,teams}=s, squadra=teams[lato===1?0:1];
  Object.assign(s,{touch:true,piccolo:true});game.possTeam=squadra;ball.holder={team:squadra};
  const posizione=new Vector3(),sguardo=new Vector3(), precedente=new Vector3();
  for(let i=0;i<320;i++){
    game.time+=dt;
    ball.x=lato*Math.min(9.8,i/24);ball.z=Math.sin(i/50)*2;ball.y=.35;
    if(i===260){game.possTeam=teams[1-squadra.idx];game.possT=game.time;ball.holder={team:game.possTeam};}
    const quadro=inquadraPartita(regia,'tv',{...s,altezza:h,basso:h-104})??inseguiTV(ball,{portrait:false,piccolo:true,touch:true,
      scatto:false,apertura:Math.max(0,1-Math.abs(ball.x)/6),segnale:0});
    precedente.copy(posizione);
    posizione.fromArray(quadro.pos);sguardo.fromArray(quadro.look);      // v1.64: render.js usa il quadro così com'è, senza un secondo raccordo
    const q={pos:posizione.toArray(),look:sguardo.toArray(),fov:quadro.fov,fase:'TV'};
    visibile(q,s,ball.x,ball.y,ball.z);
    const az=Math.atan2(sguardo.x-posizione.x,posizione.z-sguardo.z);
    assert.ok(Math.abs(az)<5*Math.PI/180,'comandi laterali coerenti da metà campo al recupero');
    if(i>0)assert.ok(precedente.distanceTo(posizione)<.42,'carrello continuo in avanzamento e sul recupero');
    // v1.64: a metà campo il quadro è largo per scelta di Ale («allarga l'inquadratura e poi restringila»); la misura di prima vale appena si è stretto. Il minimo
    // largo viene dal telefono più piccolo: 28 metri di vasca in 667 punti sono 23,8 punti per metro.
    if(i===0||i===130){
      const scala=Math.abs(proietta(q,s.aspect,ball.x+.5,.35,ball.z).x-proietta(q,s.aspect,ball.x-.5,.35,ball.z).x)*.5*w;
      assert.ok(scala>=(i?.080:.060)*h,`${i?'mira dai 7 metri':'ripartenza da centrocampo'}, un metro occupa ${scala.toFixed(1)} px`);
    }
    if(i===250){
      const a=proietta(q,s.aspect,ball.x,.35,0),b=proietta(q,s.aspect,ball.x+1,.35,0);
      const c=proietta(q,s.aspect,ball.x,.35,1);
      const profondita=Math.hypot((c.x-a.x)*w,(c.y-a.y)*h)/Math.hypot((b.x-a.x)*w,(b.y-a.y)*h);
      assert.ok(profondita>.57,`profondità leggibile sotto porta: ${profondita}`);
      for(const z of [-1.5,1.5])visibile(q,s,lato*12.5,.9,z);
    }
  }
}
// Fischio sul centro con il portatore ancora sul perimetro: nello stesso
// quadro si devono leggere il duello e la restituzione, anche al portiere.
for(const [w,h] of [[844,390],[667,375],[1400,780]]){
  const s=stato(w/h);
  for(const dir of [-1,1])for(const x of [1,5,8])for(const z of [-6.6,6.6]){
    const punto={x:dir*10.6,z:.4}, battitore={x:dir*11.9,z:-.05};
    Object.assign(s.ball,{x:x*dir,y:.53,z});
    s.game.state='stop';
    const regia=creaRegiaPartita();
    s.game.rimessaLaterale={tipo:'controfallo',punto,battitore,squadra:s.teams[1]};
    {
      const q=inquadraPartita(regia,'tv',{...s,altezza:h,...(h<520?{basso:h-104}:{})});
      assert.equal(q.fase,'tv');
      for(const p of [s.ball,punto,battitore])visibile(q,s,p.x,p.y??1.20,p.z);
    }
  }
}
console.log(`PASS visuali: ${proiezioni} proiezioni su quattro formati, lati, coperture, furto, tiro/deviazione, superiorità e time-out.`);
