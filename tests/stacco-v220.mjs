// STACCO DELLA PALLA (v2.20). Ale: «vorrei che il tiro fosse più realista … per quando la palla si stacca dalla mano e quindi viene definita la
// traiettoria»; poi, sulle foto: «Attenzione alle dita della mano». Senza browser: il modello vero, la ripresa registrata e il braccio nuovo
// (`staccoBraccio` in grafica/tiro-plask-vista.js), fotogramma per fotogramma. Si controlla che la mano arrivi allo stacco accelerando e lungo
// la linea del tiro, a braccio quasi disteso, che dopo resti verso la porta con le dita aperte, e che la spalla resti nella guida delle giunture.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {preparaTiroRegistrato,applicaTiroRegistrato,STACCO_TIRO} from '../src/grafica/tiro-plask-vista.js';
import {preparaMani} from '../src/grafica/mani.js';
import {GIUNTURE,leggiCorpo,misuraGiunture,fuoriGiunture} from '../src/grafica/giunture.js';

const raw=fs.readFileSync(new URL('../src/grafica/modelli/pallanuotista.glb',import.meta.url));
const len=raw.readUInt32LE(12),g=JSON.parse(raw.toString('utf8',20,20+len));
function model(){
  const nodes=g.nodes.map(n=>{const o=new THREE.Object3D();o.name=n.name||'';if(n.matrix)new THREE.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{o.position.fromArray(n.translation||[0,0,0]);o.quaternion.fromArray(n.rotation||[0,0,0,1]);o.scale.fromArray(n.scale||[1,1,1]);}return o;});
  g.nodes.forEach((n,i)=>n.children?.forEach(c=>nodes[i].add(nodes[c])));const radice=new THREE.Group();g.scenes[g.scene||0].nodes.forEach(i=>radice.add(nodes[i]));radice.rotation.y=Math.PI/2;
  const get=n=>radice.getObjectByName(n),R={g:new THREE.Group()};R.g.add(radice);R.g.updateMatrixWorld(true);
  const C={radice,scala:1,ossa:{},schiena:[get('spine_01'),get('spine_02'),get('spine_03')]};
  const names={bacino:'pelvis',testa:'head',collo:'neck_01',bracD:'upperarm_r',bracS:'upperarm_l',avamD:'lowerarm_r',avamS:'lowerarm_l',manoD:'hand_r',manoS:'hand_l',cosciaD:'thigh_r',cosciaS:'thigh_l',gambaD:'calf_r',gambaS:'calf_l',piedeD:'foot_r',piedeS:'foot_l',puntaD:'ball_r',puntaS:'ball_l'};
  for(const [n,v] of Object.entries(names))C.ossa[n]=get(v);R.corpo=C;
  // come corpo.js: gli appoggi del palmo sono nodi del modello
  const normaleBind=new THREE.Vector3(0,0,1).applyQuaternion(radice.getWorldQuaternion(new THREE.Quaternion()));
  C.prese={D:get('palmo_r'),S:get('palmo_l')};C.normaliPrese={};
  for(const lato of ['D','S'])C.normaliPrese[lato]=normaleBind.clone().applyQuaternion(C.prese[lato].getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
  C.mani=preparaMani(radice);assert.ok(C.mani,'il modello ha le falangi');
  C.tiroRegistrato=preparaTiroRegistrato(R,C);return R;
}
// con --misura stampa tutto quello che non torna invece di fermarsi al primo
const MISURA=process.argv.includes('--misura'),ok=(vero,testo)=>{if(vero)return;if(MISURA)console.log('NO',testo);else assert.fail(testo);};
const deg=180/Math.PI,P=o=>o.getWorldPosition(new THREE.Vector3()),mediana=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
const DT=.005,WIND=.24,FRUSTA=.18,REC=.36,riga=[];

for(const manoS of [false,true]){
  const R=model(),C=R.corpo,lato=manoS?'S':'D',O=C.ossa,brac=O['brac'+lato],avam=O['avam'+lato],mano=O['mano'+lato];
  const p={uid:1,num:5,scheda:{},charging:true,act:null,isGK:false,fx:1,fz:0},T={manoS,oriz:0,alzataTiro:1};
  const J=Object.fromEntries(['hip','chest','head','sR','sL','eR','eL','hR','hL','kR','kL','fR','fL'].map(n=>[n,[0,0,0]]));J.sR=[0,.45,.2];J.sL=[0,.45,-.2];
  applicaTiroRegistrato(R,p,T,J,{gameTime:1,carica:1,caricaIngresso:1},.2);          // posa caricata
  const atto={kind:'shot',t:0,wind:WIND,frusta:FRUSTA,recupero:REC};p.charging=false;p.act=atto;
  const dita=C.mani.find(m=>m.lato===lato).dita,indice=dita.find(d=>d.nome==='Index'),piegaDita=()=>mediana(dita.filter(d=>d.nome!=='Thumb').map(d=>d.ossa[0].quaternion.angleTo(d.riposo[0])*deg));
  const Q=[],fine=Math.round((WIND+FRUSTA+REC)/DT),stacco=Math.round((WIND+FRUSTA)/DT),inizio=Math.round(WIND/DT);
  assert.ok(indice,'dito indice');
  for(let i=0;i<=fine;i++){
    atto.t=i*DT;atto.done=i>=stacco;
    J.sR=[0,.45,.2];J.sL=[0,.45,-.2];      // le spalle del gioco, ricalcolate a ogni fotogramma (il disegno le riscrive)
    applicaTiroRegistrato(R,p,T,J,{gameTime:2+atto.t,hold:!atto.done,carica:1,caricaIngresso:1},DT);
    R.g.updateMatrixWorld(true);
    const S=P(brac),E=P(avam),H=P(mano),M=misuraGiunture(leggiCorpo(C));
    Q.push({S,E,H,lungo:S.distanceTo(E)+E.distanceTo(H),gomito:M['gomito'+lato],gira:M['spallaGira'+lato],dita:piegaDita(),
      fuori:fuoriGiunture(M).filter(f=>f.quale.endsWith(lato)&&/spalla|gomito|avambraccio|polso/.test(f.quale))});
  }
  const vel=i=>Q[i].H.distanceTo(Q[i-1].H)/DT,Lf=Q[stacco].lungo;
  // 1. la mano arriva allo stacco accelerando: lì ha la velocità più alta di tutta la frusta, e dopo frena
  const velocita=[];for(let i=inizio+1;i<=stacco;i++)velocita.push(vel(i));
  const allo=vel(stacco),massimo=Math.max(...velocita);
  // in lunghezze di braccio al secondo: nel gioco, dove l'atleta è più grande del modello, sono 10-13 m/s (strumenti/sonda-stacco.mjs)
  ok(allo/Lf>=13&&allo/Lf<=30,'la mano allo stacco fa fra 13 e 30 lunghezze di braccio al secondo ('+lato+'): '+(allo/Lf).toFixed(1));
  ok(allo>=massimo*.97,'allo stacco la mano ha la velocità massima della frusta, non frena prima ('+lato+'): '+allo.toFixed(1)+' contro '+massimo.toFixed(1));
  const meta=inizio+Math.round((stacco-inizio)*.45);
  for(let i=meta+1;i<=stacco;i++)ok(vel(i)>=vel(i-1)*.97,'nella seconda parte della frusta la mano accelera sempre ('+lato+', '+i+')');
  ok(vel(stacco+Math.round(.05/DT))<allo*.6,'a palla partita la mano frena ('+lato+')');
  // 2. nell'ultimo tratto la mano va lungo la linea del tiro (qui +X): è lì che si decide la traiettoria
  const passo=Q[stacco].H.clone().sub(Q[stacco-2].H).normalize();
  const fuoriLinea=Math.atan2(Math.hypot(passo.y,passo.z),passo.x)*deg;
  ok(fuoriLinea<12,'allo stacco la mano viaggia lungo la linea del tiro ('+lato+'): '+fuoriLinea.toFixed(1)+' gradi');
  // 3. braccio quasi disteso, alto e in fuori; il gomito non si blocca mai dritto
  ok(Q[stacco].gomito<28,'allo stacco il braccio è quasi disteso ('+lato+'): gomito '+Q[stacco].gomito.toFixed(0));
  ok(Q.every(q=>q.S.distanceTo(q.H)<=q.lungo*(STACCO_TIRO.teso+.004)),'il gomito non si blocca dritto ('+lato+')');
  const rel=Q[stacco].H.clone().sub(Q[stacco].S).divideScalar(Lf),fuoriLato=rel.z*(manoS?-1:1);
  ok(rel.y>.7&&fuoriLato>.15&&rel.x>.15,'allo stacco la mano è alta, in fuori e davanti alla spalla ('+lato+'): '+[rel.x,rel.y,fuoriLato].map(x=>x.toFixed(2)));
  // 4. dopo, il braccio resta verso la porta: per 0,12 s la mano sta davanti alla spalla e sopra di lei, dal suo lato (v1.49)
  for(let i=stacco+1;i<=stacco+Math.round(.12/DT);i++){
    const r=Q[i].H.clone().sub(Q[i].S).divideScalar(Lf);
    ok(r.x>.35&&r.y>.2&&r.z*(manoS?-1:1)>-.05,'a palla partita il braccio resta verso la porta, dal suo lato ('+lato+', '+i+'): '+[r.x,r.y,r.z].map(x=>x.toFixed(2)));
  }
  // 5. le dita: chiuse sulla palla fino allo stacco, aperte subito dopo e fino alla fine del gesto (prima restavano ad artiglio)
  const presa=Q[stacco-Math.round(.06/DT)].dita,dopo=Q.slice(stacco+Math.round(.06/DT)).map(q=>q.dita);
  ok(presa>12,'prima dello stacco le dita tengono la palla ('+lato+'): '+presa.toFixed(0));
  ok(Math.max(...dopo)<8,'a palla partita le dita sono aperte ('+lato+'): '+Math.max(...dopo).toFixed(0));
  // 6. guida delle giunture: nella frusta la spalla non gira su se stessa più del suo limite o di quanto girava già nella posa caricata della
  // ripresa (v2.26: letta prima della carica, che porta la palla dietro la testa a braccio quasi disteso), e nessun'altra giuntura del braccio che tira esce dai limiti dalla frusta alla fine del gesto
  const giro0=Math.abs(Q[0].gira)||0,tetto=Math.max(GIUNTURE.spalla.gira,giro0)+GIUNTURE.margine;      // la tolleranza della guida
  let giroMassimo=0;
  for(let i=inizio;i<=fine;i++){
    if(Number.isFinite(Q[i].gira))giroMassimo=Math.max(giroMassimo,Math.abs(Q[i].gira));
    const altre=Q[i].fuori.filter(f=>!f.quale.startsWith('spallaGira'));
    ok(altre.length===0,'braccio che tira dentro la guida ('+lato+', '+i+'): '+altre.map(f=>f.quale+' +'+f.oltre).join(', '));
  }
  ok(giroMassimo<=tetto,'la frusta non fa girare la spalla più della posa caricata ('+lato+'): '+giroMassimo.toFixed(0)+' contro '+tetto.toFixed(0));
  // 7. nessuno scatto: la mano non salta né quando il braccio nuovo entra né quando torna alla ripresa
  let salto=0;for(let i=inizio+2;i<=fine;i++)salto=Math.max(salto,Math.abs(vel(i)-vel(i-1)));
  ok(salto/Lf<8,'la velocità della mano non cambia di colpo fra due fotogrammi ('+lato+'): '+(salto/Lf).toFixed(1)+' braccia/s');
  riga.push(lato+': mano '+(allo/Lf).toFixed(1)+' braccia/s, salto '+(salto/Lf).toFixed(1)+', '+fuoriLinea.toFixed(0)+'° dalla linea, gomito '+Q[stacco].gomito.toFixed(0)+'°, spalla '+giroMassimo.toFixed(0)+'° (caricata '+giro0.toFixed(0)+'°), dita '+presa.toFixed(0)+'° → '+Math.max(...dopo).toFixed(0)+'°');
}
console.log('OK stacco della palla · '+riga.join(' · '));
