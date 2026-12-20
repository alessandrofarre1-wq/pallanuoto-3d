import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';

globalThis.window=globalThis;
window.__rnd=()=>.51;
const banner={style:{setProperty(){}},classList:{add(){}}};
globalThis.document={getElementById:()=>banner};
avviaMotoreNode({'cronaca.js':new URL('../src/cronaca.js',import.meta.url)});
const {game,teams,ball}=await import('../src/stato.js');
const {HL,setPeriodLen}=await import('../src/costanti.js');
const {updateBall}=await import('../src/fisica.js');
const {launch}=await import('../src/tiri.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {ascoltatori}=await import('../src/cronaca.js');
const {avviaRigoriFinali,goalScored,preparaProssimoRigoreFinale,timeout}=await import('../src/regole.js');
const {azzeraStatistiche,stat}=await import('../src/statistiche.js');
const {azzeraReplay,infoGolInDiretta}=await import('../src/replay.js');
const eventi=[];
ascoltatori.push((tipo,testo,n)=>{if(tipo==='gol')eventi.push(n);});
let gol=0,partite=0;

function partita(durata=180){
  partite++;
  setPeriodLen(durata);
  applicaSquadre('ITA','HUN');
  for(const t of teams){t.score=0;t.parzialeSubito=0;t.timeouts=2;}
  Object.assign(game,{period:1,clock:durata,state:'play',time:0,possT:0,after:null,penalty:null,rigoriFinali:null});
  azzeraStatistiche();azzeraReplay();
}
function rete(idx,periodo,secondi,tiroInPorta=false){
  const squadra=teams[idx],p=squadra.players[2];
  Object.assign(game,{period:periodo,clock:secondi,state:'play',possTeam:squadra});
  Object.assign(ball,{shooter:p,kind:'shot',inRete:true,daTiro:true,tipoTiro:'perimetro'});
  if(tiroInPorta){
    const dir=squadra.dir,gk=teams[1-idx].players[0];
    Object.assign(gk,{x:dir*(HL-.4),z:-1.1});
    Object.assign(p,{x:dir*(HL-3),z:1.04,ballW:[dir*(HL-3),.55,1.04]});
    launch(p,dir*(HL+.25),.50,1.04,.17,'shot',0);
    for(let i=0;i<30&&ball.state==='flight';i++)updateBall(1/60);
    assert.ok(ball.inRete,'il tiro supera il portiere e la linea');
  }else goalScored(squadra);
  const info=infoGolInDiretta(),evento=eventi.at(-1);
  assert.ok(Object.isFrozen(info));
  assert.equal(info.uid,p.uid);assert.equal(info.punteggio,teams.map(t=>t.score).join(' – '));
  assert.equal(info.secondi,secondi);assert.equal(info.periodo,periodo);
  assert.equal(evento.p,p);assert.equal(evento.squadra,squadra);
  assert.deepEqual(evento.extra,{contestoGol:info.contestoGol,emozioneGol:info.emozioneGol,motivoLiberatoria:info.motivoLiberatoria});
  assert.equal(eventi.length,++gol,'una sola notifica gol');
  return info;
}
function verifica(info,contesto,motivo=null){
  assert.equal(info.contestoGol,contesto);
  assert.equal(info.emozioneGol,motivo?'liberatoria':null);
  assert.equal(info.motivoLiberatoria,motivo);
}

for(const casa of [0,1]){
  const ospiti=1-casa;
  partita();
  verifica(rete(ospiti,1,170),'ordinario');
  rete(ospiti,1,150);
  game.state='play';game.possTeam=teams[casa];ball.holder=teams[casa].players[1];
  assert.equal(timeout(teams[casa]),true);
  verifica(rete(casa,1,130),'ordinario');
  const primoPareggio=rete(casa,1,110,true);
  verifica(primoPareggio,'pareggio','rimonta');
  verifica(rete(casa,1,90),'ordinario','rimonta');
  // È già una nuova rincorsa, la squadra ospite più di una rete sotto non c'è stata.
  verifica(rete(ospiti,1,74),'pareggio');
  verifica(primoPareggio,'pareggio','rimonta');

  partita();
  rete(ospiti,1,171);rete(ospiti,1,150);rete(casa,1,130);rete(casa,1,110);
  rete(ospiti,1,89);
  verifica(rete(casa,1,65),'pareggio');
  partita();
  rete(ospiti,1,171);rete(ospiti,1,150);rete(casa,1,140);rete(casa,1,125);
  verifica(rete(casa,1,65),'ordinario'); // 60 s dal pareggio, oltre due possessi

  partita();
  rete(ospiti,3,45);rete(ospiti,3,38);rete(casa,3,15);
  verifica(rete(casa,4,44),'pareggio','rimonta');
  const decisivo=rete(casa,4,18);
  verifica(decisivo,'decisivo','rimonta');
  assert.equal(decisivo.portiere.uid,teams[casa].players[0].uid);

  partita();
  verifica(rete(casa,1,20),'ordinario','primaRete');
  rete(ospiti,1,5);
  verifica(rete(casa,2,65),'ordinario','digiuno'); // 20 s nel primo tempo e 115 s nel secondo

  partita();
  rete(ospiti,1,15);rete(casa,1,0); // sirena
  game.time+=7200; // intervallo/pause allungano solo il tempo trascorso
  verifica(rete(casa,2,179.75),'ordinario');
  assert.equal(infoGolInDiretta().periodo,2);

  for(const [durata,soglia] of [[120,90],[180,135],[300,180],[480,180]]){
    partita(durata);
    verifica(rete(casa,1,durata-soglia+.25),'ordinario');
    partita(durata);
    verifica(rete(casa,1,durata-soglia),'ordinario','primaRete');
  }

  partita();
  for(const secondi of [170,160,150,140])rete(casa,1,secondi);
  verifica(rete(casa,2,10),'ampioVantaggio');
  verifica(rete(ospiti,3,10),'ordinario');

  partita();
  teams[0].score=teams[1].score=8; // i dettagli degli otto gol per parte non sono stati registrati
  verifica(rete(casa,4,20),'decisivo');
  verifica(rete(ospiti,4,8),'pareggio');
  partita();
  verifica(rete(casa,1,45),'ordinario','primaRete');
}
// Un rigore trasformato nella serie si registra solo nella serie, non è un gol nei quattro tempi.
partita();
game.period=4;game.clock=0;
avviaRigoriFinali();preparaProssimoRigoreFinale();
const tiratrice=game.rigoriFinali.tiro.squadra;
goalScored(teams[tiratrice]);
assert.equal(game.rigoriFinali.gol[tiratrice],1);
assert.deepEqual(stat.squadre.map(s=>s.gol),[0,0]);
assert.deepEqual(teams.map(t=>t.score),[0,0]);
assert.equal(eventi.length,gol);
assert.equal(infoGolInDiretta(),null);
console.log('PASS emozioni dopo '+gol+' gol su '+partite+' partite di prova, da goalScored alla notifica e al replay.');
