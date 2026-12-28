// Le stesse frecce, il pad e la levetta touch passano da pollInput anche dietro la porta.
// Solo periferiche, menu e WebGL sono sostituiti; camera, selezione del passaggio e rigore sono reali.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { PerspectiveCamera, Vector3 } from 'three';

const base=new URL('../src/',import.meta.url);
const camera=new PerspectiveCamera(40,844/390,.1,120);
globalThis.cameraDiProva=camera;
const nodo={addEventListener(){},classList:{add(){},toggle(){},contains(){return false;}}};
globalThis.window=globalThis;
let casoTiro=.61,chiamateTiro=0,campioneTiro=()=>casoTiro;
window.__rnd=()=>{chiamateTiro++;return campioneTiro();};
globalThis.document={body:nodo,addEventListener(){},getElementById:()=>nodo,querySelectorAll:()=>[]};
globalThis.addEventListener=()=>{};
let pad=null;
Object.defineProperty(navigator,'getGamepads',{value:()=>pad?[pad]:[]});
const stub=new Map([
  ['grafica/scena.js','export const camera=globalThis.cameraDiProva, renderer={domElement:document.getElementById("campo")}, spawnFoam=()=>{};'],
  ['grafica/modello.js','export const makePlayerMesh=()=>({g:{visible:true}}),coloraGiocatore=()=>{};'],
  ['grafica/costumi.js','export const profiloCostume=()=>({});'],
  ['hud.js','export const $=document.getElementById,apriSchemi=()=>{};'],
  ['menu.js','export const togglePause=()=>{},apriTatticaInCampo=()=>{};'],
  ['cronaca.js','export const annuncia=()=>{},apriRegistro=()=>{},chiudiRegistro=()=>{},registroAperto=()=>false;'],
  ['panchinaVista.js','export const cambioRapido=()=>{};'],
]);
registerHooks({load(url,context,next){
  if(url.startsWith(base.href)){
    const nome=url.slice(base.href.length);
    if(stub.has(nome))return {format:'module',shortCircuit:true,source:stub.get(nome)};
    if(nome.endsWith('.json'))return {format:'module',shortCircuit:true,source:'export default '+fs.readFileSync(new URL(url),'utf8')};
  }
  return next(url,context);
}});

const I=await import('../src/input.js');
const {game,teams,ball,setCtrl}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {humanPassTarget,updateActs,passLaneRisk,startAct,doShoot}=await import('../src/tiri.js');
const {humanControl}=await import('../src/controllo.js');
const {centroAttacco}=await import('../src/entrate.js');
const {aiShoot}=await import('../src/ia.js');
const {latoTiroAlPortiere}=await import('../src/tiro-comando.js');
const {aggiornaArcade}=await import('../src/rigore-arcade.js');
applicaSquadre('ITA','HUN');game.state='play';
const [squadra,avversari]=teams,portatore=squadra.players[3];
const vicino=(a,b)=>Math.abs(a-b)<1e-10;
const proietta=p=>new Vector3(p.x,.2,p.z).project(camera);

function orienta(x,y,z){
  camera.position.set(x,y,z);camera.lookAt(0,0,0);camera.updateMatrixWorld();
}
function comando(periferica,x,y,passa=false,tira=false){
  Object.assign(I.keys,{ArrowLeft:false,ArrowRight:false,ArrowUp:false,ArrowDown:false});
  I.touch.x=I.touch.z=0;I.touch.btn.pass=passa&&periferica==='touch';I.touch.btn.shoot=tira&&periferica==='touch';
  I.keys.KeyD=passa&&periferica==='frecce';pad=null;
  if(periferica==='frecce'){
    if(x)I.keys[x>0?'ArrowRight':'ArrowLeft']=true;
    if(y)I.keys[y>0?'ArrowDown':'ArrowUp']=true;
  }else if(periferica==='touch'){I.touch.x=x;I.touch.z=y;}
  else pad={axes:[x,y],buttons:[{pressed:passa},{pressed:false},{pressed:tira}]};
  I.pollInput();
}

for(const dir of [1,-1]){
  squadra.dir=dir;avversari.dir=-dir;
  for(const [x,y,z] of [[2,12,16],[0,18,24],[-dir*21,19,0],[-dir*7,12,14]]){
    orienta(x,y,z);
    for(const periferica of ['frecce','touch','pad']){
      for(const [destra,basso] of [[1,0],[0,-1]]){
        comando(periferica,destra,basso);
        const {x:dx,z:dz}=I.inp;
        assert.ok(vicino(Math.hypot(dx,dz),1));
        assert.ok(vicino(I.inp.schermoX,destra)&&vicino(I.inp.schermoY,basso));
        const centro=proietta({x:0,z:0}),destinazione=proietta({x:dx,z:dz});
        if(destra)assert.ok(destinazione.x>centro.x+.015&&vicino(destinazione.y,centro.y),'nuoto a destra');
        else assert.ok(destinazione.y>centro.y+.015&&vicino(destinazione.x,centro.x),'nuoto in avanti');
        // Cambio di possesso con la levetta tenuta: non cambia né il nuoto né il lato di mira del tiro.
        game.possTeam=avversari;I.pollInput();
        assert.equal(I.inp.x,dx);assert.equal(I.inp.z,dz);game.possTeam=squadra;
        if(!z&&destra)assert.equal(Math.sign(dz),dir,'palo a destra nella vista da fondo');
      }
    }
    // Due compagni sui lati opposti distinguibili nella foto. Mirare il pixel del
    // compagno deve servirlo anche quando il campo è visto nel senso della lunghezza.
    for(const p of squadra.players)p.excluded=![2,3,5].includes(p.i);
    Object.assign(portatore,{x:2*dir,z:.3});
    Object.assign(squadra.players[2],{x:6*dir,z:-4.5});
    Object.assign(squadra.players[5],{x:6*dir,z:4.5});
    for(const ricevente of [squadra.players[2],squadra.players[5]]){
      const a=proietta(portatore),b=proietta(ricevente),sx=(b.x-a.x)*camera.aspect,sy=a.y-b.y;
      const l=Math.hypot(sx,sy);comando('touch',sx/l,sy/l);
      assert.equal(humanPassTarget(portatore,I.inp.x,I.inp.z,{camera})?.uid,ricevente.uid);
    }
    // La porta del rigore arcade usa invece le due coordinate del mirino.
    ball.holder=portatore;portatore.charging=false;
    // v2.29: si mira mentre il braccio sale, quindi il movimento è già cominciato
    game.arcade={s:portatore,fase:'mira',ruolo:'tiro',mira:{y:.45,z:0},miraVista:{y:.45,z:0},inizio:true,tenuto:0,presa:null,fischiato:true,tuffoT:0};
    comando('frecce',1,-1);aggiornaArcade(1/60);
    assert.ok(game.arcade.mira.y>.45&&game.arcade.mira.z*dir>0);
    game.arcade=null;
  }
}
console.log('PASS comandi visuali: 4 angoli, 2 versi, frecce/touch/pad, cambio possesso, 16 servizi mirati, rigore arcade.');

// Dall'ala il corridoio verso la boa ai due metri e quello verso il lato debole
// sono separati di pochi gradi sul telefono. Usiamo il comando e il rilascio
// fisico del gioco, anche con un difensore fra portatore e centroboa.
let servizi=0,cambiLato=0,distinti=0;
for(const dir of [1,-1])for(const lato of [1,-1]){
  squadra.dir=dir;avversari.dir=-dir;
  const boa=centroAttacco(squadra),ala=squadra.players[4];
  for(const q of squadra.players)Object.assign(q,{excluded:false,uscendo:false,x:0,z:lato*8.5});
  for(const q of avversari.players)Object.assign(q,{excluded:false,uscendo:false,x:-dir*4,z:-lato*6});
  Object.assign(portatore,{x:dir*9.5,z:lato*6});
  Object.assign(boa,{x:dir*10.15,z:lato*.32});
  Object.assign(ala,{x:dir*9.0,z:-lato*2.15});
  Object.assign(avversari.players[2],{x:(boa.x+portatore.x)/2,z:(boa.z+portatore.z)/2});
  assert.ok(passLaneRisk(portatore,boa)>.5,'difensore sul corridoio');
  function servizio(periferica,sx,sy,destinatario){
    Object.assign(ball,{holder:portatore,state:'held',holdTime:.45,x:portatore.x,y:.5,z:portatore.z});
    Object.assign(game,{state:'play',possTeam:squadra,autoplay:false,clock:180,shot:20});
    portatore.act=null;setCtrl(portatore);
    comando(periferica,sx,sy,false);
    const indicato=humanPassTarget(portatore,I.inp.x,I.inp.z,{camera});
    comando(periferica,sx,sy,true);humanControl(portatore,1/60);
    if(periferica==='frecce'){
      // In uno dei due versi anche D e le frecce si alzano insieme.
      comando(periferica,dir>0?0:sx,dir>0?0:sy,false);humanControl(portatore,1/60);
    }
    assert.equal(portatore.act?.kind,'pass');
    for(let i=0;i<60&&ball.holder;i++)updateActs(1/60);
    assert.equal(ball.state,'flight');assert.equal(ball.target?.uid,indicato?.uid,'cerchio e lancio coincidono');
    assert.equal(ball.target?.uid,destinatario.uid,`${periferica} in ${dir}/${lato}, mira ${sx}/${sy}`);
  }
  for(const [x,y,z,lookX] of [[-dir*21,19,0,0],[dir*9.5,17,21,dir*9.5],[0,17,21,0]]){
    camera.position.set(x,y,z);camera.lookAt(lookX,0,0);camera.updateMatrixWorld();
    const centro=proietta(portatore);
    const mira=a=>{ const b=proietta(a),sx=(b.x-centro.x)*camera.aspect,sy=centro.y-b.y,l=Math.hypot(sx,sy);return [sx/l,sy/l]; };
    const [sx,sy]=mira({x:portatore.x,z:boa.z}),[ax,ay]=mira(ala);
    for(const input of ['touch','pad']){
      servizio(input,sx,sy,boa);servizi++;
      servizio(input,ax,ay,ala);cambiLato++;
    }
    // Le frecce descrivono otto direzioni. Nei due casi in cui la diagonale
    // è a 29° dalla boa, l'ala è effettivamente il compagno meglio puntato.
    const ottavo=Math.round(Math.atan2(sy,sx)/(Math.PI/4)),perTasto=a=>[Math.round(Math.cos(a*Math.PI/4)),Math.round(Math.sin(a*Math.PI/4))];
    const [kx,ky]=perTasto(ottavo);
    const [bx,by]=mira(boa),errore=Math.acos((kx*bx+ky*by)/Math.hypot(kx,ky));
    const sbilanciata=errore>25*Math.PI/180;
    servizio('frecce',kx,ky,sbilanciata?ala:boa);if(sbilanciata)distinti++;else servizi++;
    // La direzione discreta appena oltre l'ala sceglie il cambio di lato.
    const al=Math.atan2(ay,ax),angBoa=Math.atan2(by,bx);
    const verso=Math.sign(Math.sin(al-angBoa));
    const direzioneLunga=verso>0?Math.ceil(al/(Math.PI/4)):Math.floor(al/(Math.PI/4));
    const [lx,ly]=perTasto(direzioneLunga);
    servizio('frecce',lx,ly,ala);cambiLato++;
  }
}
assert.deepEqual([servizi,cambiLato,distinti],[34,36,2]);
console.log(`PASS servizio manuale: ${servizi} indicazioni verso la boa, ${cambiLato} cambi di lato, ${distinti} diagonali distinte, con lancio e corridoio coperto.`);

// La direzione nominale è già disponibile prima della frusta. La palla può
// sbagliare e il portiere può spostarsi senza riscrivere il gesto iniziato.
let tiriPolso=0,rimbalziCPU=0,confrontiFisica=0;
for(const dir of [1,-1])for(const lato of [1,-1]){
  const p=portatore,gk=avversari.players[0],gx=dir*12.5;
  squadra.dir=dir;avversari.dir=-dir;
  camera.position.set(-dir*21,19,0);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  for(const q of avversari.players)Object.assign(q,{x:-dir*5,z:7,excluded:false});
  for(const q of squadra.players)q.excluded=false;
  function prepara(){
    Object.assign(p,{x:gx-dir*8,z:0,fx:dir,fz:0,oriz:0,stamina:1,act:null,charging:false,cut:null,freeThrow:false,pressatoUntil:0,daRespinta:-9,motivoTiro:null});
    Object.assign(gk,{x:gx-dir*.8,z:0,vz:0,oriz:0});
    Object.assign(ball,{holder:p,state:'held',holdTime:.45,x:p.x,y:.5,z:p.z});
    Object.assign(game,{state:'play',time:120,clock:60,shot:20,autoplay:false,possTeam:squadra,penalty:null});
    setCtrl(p);casoTiro=.61;
  }
  for(const dispositivo of ['pad','touch','cpu']){
    prepara();
    const z=lato*.65;
    if(dispositivo==='cpu'){
      // Corridoio valutato prima del gesto: il portiere è sul palo opposto.
      gk.z=-lato*.2;
      aiShoot(p,.68,false,null,z);
    }else{
      const schermo=z/(dir*1.28);
      comando(dispositivo,0,0);humanControl(p,1/60);
      comando(dispositivo,schermo,0,false,true);humanControl(p,1/60);
      comando(dispositivo,schermo,0);humanControl(p,1/60);
    }
    const a=p.act,asse=latoTiroAlPortiere(p,gk,gx,a.miraTiroZ);
    assert.ok(a.kind==='polso'||a.kind==='shot');
    assert.equal(a.latoTiroZ,asse);
    assert.ok(asse*lato>0&&Math.abs(asse)<1,`guida proporzionale ${dispositivo}, ${dir}/${lato}`);
    const faseRng=chiamateTiro;
    for(let i=0;i<60;i++)assert.equal(latoTiroAlPortiere(p,gk,gx,a.miraTiroZ),asse);
    assert.equal(chiamateTiro,faseRng,'leggere il lato non consuma il caso di gioco');
    gk.z=lato*.3;casoTiro=dispositivo==='cpu'?.10:.61;
    for(let i=0;i<90&&ball.holder;i++)updateActs(1/60);
    assert.equal(ball.kind,'shot');assert.equal(a.latoTiroZ,asse);
    if(dispositivo==='cpu'){
      assert.equal(Math.sign(a.latoRilascioZ),-lato,'la lettura aggiornata segue il palo lasciato dal portiere');
      assert.equal(Math.sign(ball.crossZ),-lato);
      assert.ok(ball.rimbalzo,'la mira della CPU conserva il rimbalzo automatico');rimbalziCPU++;
    }else assert.equal(Math.sign(ball.crossZ),lato,'la mira umana conserva il palo scelto');
    tiriPolso++;
  }
  prepara();
  assert.equal(latoTiroAlPortiere(p,gk,gx,null),null);
  assert.equal(latoTiroAlPortiere(p,gk,gx,lato*.11),0);
  // A 8 m il portiere è a nove decimi del percorso. Con 51 cm
  // effettivi sul suo piano, la guida deve essere a metà fra 12 e 90 cm.
  assert.ok(Math.abs(latoTiroAlPortiere(p,gk,gx,lato*.51/.9)-lato*.5)<1e-8);
  assert.equal(latoTiroAlPortiere(p,gk,gx,lato*1.25),lato);
  for(const zAlDistacco of [0,lato*.32]){
    function volo(intenzione){
      prepara();gk.z=-lato*.2;
      startAct(p,'shot',.12,()=>{},null,intenzione);
      gk.z=zAlDistacco;
      const sequenza=[.73,.11,.08,.36,.83,.65,.25,.49],prima=campioneTiro;
      let n=0;
      campioneTiro=()=>{assert.ok(n<sequenza.length,'estrazione inattesa');return sequenza[n++];};
      try{
        doShoot(p,.68,false,null);
        return {az:ball.crossZ,velocita:[ball.vx,ball.vy,ball.vz],rimbalzo:ball.rimbalzo,n};
      }finally{campioneTiro=prima;}
    }
    const senza=volo(null),con=volo(lato*.65);
    assert.deepEqual(con,senza,'stesso tiro CPU, con o senza intenzione visiva');
    assert.equal(con.n,zAlDistacco===0?8:7,'solo col portiere centrato si estrae anche il lato');
    assert.equal(con.rimbalzo,zAlDistacco!==0);
    confrontiFisica++;
  }
}
console.log(`PASS mira prima del rilascio: ${tiriPolso} tiri touch/pad/CPU, 2 versi e 2 lati, guida intermedia, centro e palo; ${rimbalziCPU} rimbalzi CPU.`);
console.log(`PASS fisica CPU: ${confrontiFisica} coppie con/senza intenzione, direzione, velocità, rimbalzo e consumo casuale identici.`);
