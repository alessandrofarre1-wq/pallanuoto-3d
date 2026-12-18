import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
globalThis.window={};
const {creaRegiaPartita,inquadraPartita,preferenzeCamera}=await import('../src/grafica/visuali-partita.js');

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
  for(const modo of ['porta','arena']){
    const q=inquadraPartita(r,modo,s),pos=q.pos.slice(),look=q.look.slice();
    for(const t of teams)for(const p of t.players)visibile(q,s,p.x,.92,p.z);
    for(const x of [-12.5,12.5])for(const z of [-10,10])for(const y of [-.5,1.35])visibile(q,s,x,y,z);
    if(modo==='arena'){
      for(const x of [-12,0,12]){visibile(q,s,x,2.1,-13.55);visibile(q,s,x,2.2,-18.3);}
    }else{
      const propria=proietta(q,s.aspect,-12.5,.9,0),avversaria=proietta(q,s.aspect,12.5,.9,0);
      assert.ok(avversaria.y>propria.y+.65,'la squadra attacca verso la porta in alto');
    }
    game.possTeam=teams[1]; ball.x=-9; ball.z=-8;
    assert.deepEqual(inquadraPartita(r,modo,s).pos,pos);assert.deepEqual(q.look,look);
  }
  game.possTeam=teams[0];
  const cam=()=>inquadraPartita(r,'regia',s);
  game.state='countdown';game.timer=3;game.scattando=true; const larga=cam().pos[1];assert.equal(cam().fase,'scatto');
  for(const t of teams)for(const p of t.players)visibile(cam(),s,p.x,1,p.z);
  game.state='play';game.scattando=false; ball.x=8;ball.z=4.5;
  teams[0].contro={fino:16};assert.equal(cam().fase,'ripartenza');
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
  game.state='play';game.menuTempi=null;game.possTeam=teams[1];teams[1].players[5].excluded=false;
  for(let i=0;i<60;i++){game.time+=dt;cam();assert.equal(r.angolo,-Math.PI/2);}
  game.state='stop';game.timer=1.4;
  for(let i=0;i<75;i++){game.timer-=dt;cam();}
  assert.equal(r.angolo,0);

  game.state='play';const iniziale=inquadraPartita(r,'porta',s).pos.slice();
  teams[0].dir=-1;teams[1].dir=1;assert.deepEqual(inquadraPartita(r,'porta',s).pos,iniziale);
  game.state='countdown';assert.ok(inquadraPartita(r,'porta',s).pos[0]>12.5,'guarda la vasca dal nuovo lato fisico');
  assert.equal(inquadraPartita(r,'tv',s),null);
}
console.log(`PASS visuali: ${proiezioni} proiezioni su quattro formati, lati, coperture, furto, tiro/deviazione, superiorità e time-out.`);
