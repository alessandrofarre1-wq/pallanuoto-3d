// Le stesse frecce, il pad e la levetta touch passano da pollInput anche dietro la porta.
// Solo periferiche, menu e WebGL sono sostituiti; camera, selezione del passaggio e rigore sono reali.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { PerspectiveCamera, Vector3 } from 'three';

const base=new URL('../src/',import.meta.url);
const camera=new PerspectiveCamera(40,844/390,.1,120);
globalThis.cameraDiProva=camera;
const nodo={addEventListener(){},classList:{add(){},contains(){return false;}}};
globalThis.window=globalThis;
globalThis.document={body:nodo,addEventListener(){},getElementById:()=>nodo,querySelectorAll:()=>[]};
globalThis.addEventListener=()=>{};
let pad=null;
Object.defineProperty(navigator,'getGamepads',{value:()=>pad?[pad]:[]});
const stub=new Map([
  ['grafica/scena.js','export const camera=globalThis.cameraDiProva, renderer={}, spawnFoam=()=>{};'],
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
const {game,teams,ball}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {humanPassTarget}=await import('../src/tiri.js');
const {aggiornaArcade}=await import('../src/rigore-arcade.js');
applicaSquadre('ITA','HUN');game.state='play';
const [squadra,avversari]=teams,portatore=squadra.players[3];
const vicino=(a,b)=>Math.abs(a-b)<1e-10;
const proietta=p=>new Vector3(p.x,.2,p.z).project(camera);

function orienta(x,y,z){
  camera.position.set(x,y,z);camera.lookAt(0,0,0);camera.updateMatrixWorld();
}
function comando(periferica,x,y){
  Object.assign(I.keys,{ArrowLeft:false,ArrowRight:false,ArrowUp:false,ArrowDown:false});
  I.touch.x=I.touch.z=0;pad=null;
  if(periferica==='frecce'){
    if(x)I.keys[x>0?'ArrowRight':'ArrowLeft']=true;
    if(y)I.keys[y>0?'ArrowDown':'ArrowUp']=true;
  }else if(periferica==='touch'){I.touch.x=x;I.touch.z=y;}
  else pad={axes:[x,y],buttons:[]};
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
    game.arcade={s:portatore,fase:'mira',ruolo:'tiro',mira:{y:.45,z:0}};
    comando('frecce',1,-1);aggiornaArcade(1/60);
    assert.ok(game.arcade.mira.y>.45&&game.arcade.mira.z*dir>0);
    game.arcade=null;
  }
}
console.log('PASS comandi visuali: 4 angoli, 2 versi, frecce/touch/pad, cambio possesso, 16 servizi mirati, rigore arcade.');
