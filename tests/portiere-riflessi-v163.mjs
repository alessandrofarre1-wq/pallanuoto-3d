// v1.63 (Ale: «La reattività del portiere dipende dai riflessi. Quindi va bene la reattività ma se il portiere scatta sempre subito finirà
// per parare qualsiasi cosa, anche ciò che è imparabile»). Tiri veri con la fisica del gioco, senza browser, contro portieri che si
// differenziano solo per i Riflessi.
import assert from 'node:assert/strict';
import { tiro } from './tiro-portiere-node.mjs';
const {tempoReazione,imparabilita,probabilitaTentativo}=await import('../src/decisione-parata.js');
const {PARATA_PORTIERE:P,RIGORE_ARCADE:RA,pesata}=await import('../src/taratura.js');
const R=v=>(pesata(v)-40)/59,TUTTI=[50,65,78,88,99];

// QUANDO PARTE: a ogni gradino di Riflessi prima; fra un 50 e un 99 almeno 8 centesimi, mai zero.
const tempi=TUTTI.map(v=>tempoReazione(R(v),1));
for(let i=1;i<tempi.length;i++)assert.ok(tempi[i]<tempi[i-1]-.01,'più Riflessi, parte prima '+tempi);
assert.ok(tempi[0]-tempi.at(-1)>.08&&tempi.at(-1)>.05,'distanza fra debole e forte '+tempi);
assert.ok(tempoReazione(R(78),.3)>tempoReazione(R(78),1),'da stanco parte dopo');
assert.ok(tempoReazione(R(50),1,RA.reazione)<.13,'nel rigore arcade il tuffo comandato resta pronto');

// QUANTO È IMPARABILE: cresce con distanza dal corpo e velocità, cala con i Riflessi; addosso è sempre parabile.
const base={riflessi:R(78),stamina:1,tempoVolo:.3,zPalla:1.2,yPalla:.5,zPrima:0},imp=o=>imparabilita({...base,...o});
assert.ok(imp({})>imp({zPalla:.8})&&imp({zPalla:.3})===0);
assert.ok(imp({tempoVolo:.27})>=imp({})&&imp({})>imp({tempoVolo:.4})&&imp({tempoVolo:.55})<.05);
assert.ok(imp({riflessi:R(50)})>imp({riflessi:R(99)}),'lo stesso tiro è più difficile per chi reagisce tardi');
assert.equal(imp({zPrima:1}),0,'se è già da quella parte ci arriva');
const o={...base,distanzaTiro:8,angolo:1,marcato:1,tipoTiro:'perimetro',parataSuperiorita:.6,vzPrima:0,forza:.8,finta:0,sorpresa:0,difficolta:1.12,fuoriPosto:0,riflessi:R(99),yPalla:.5};
assert.ok(probabilitaTentativo({...o,zPalla:0,tempoVolo:.6})<=P.imparabile.tetto[1],'nemmeno il migliore è perfetto');
assert.ok(probabilitaTentativo({...o,zPalla:1.35,tempoVolo:.27})<.1,'all’incrocio, forte: nemmeno per il migliore in difficoltà massima');

// IN ACQUA: parate su tiri veri.
const quota=(rif,dist,v,forza,punti,n=48)=>{let p=0;for(let i=0;i<n;i++)p+=tiro(rif,dist,i>>1&1,v,forza,punti[(i>>2)%punti.length],i%2?1:-1).parata;return p/n;};
const angoli=[[1.3,.72],[1.3,.13]],lato=[[.95,.45]],centro=[[0,.5]];
const perfetto=quota(99,6.5,25,1,angoli),perfettoDebole=quota(50,6.5,25,1,angoli),vicino=quota(99,5,25,1,angoli);
assert.ok(perfetto<=.35&&vicino<=.1,`tiro perfetto contro un 99: parate ${perfetto} da 6,5 m, ${vicino} da 5 m`);
assert.ok(perfettoDebole<=.2,'e contro un 50 '+perfettoDebole);
const debole=quota(50,6.5,20,.65,lato),forte=quota(99,6.5,20,.65,lato);
assert.ok(forte>debole+.25,`tiro vicino al palo ma non perfetto: 99 para ${forte}, 50 para ${debole}`);
const facile=TUTTI.map(v=>quota(v,8,19,.6,centro,24));
assert.ok(facile.every(f=>f>.8),'il tiro centrale da lontano lo parano tutti '+facile);
const parte=v=>{let s=0,n=0;for(let i=0;i<16;i++){const r=tiro(v,8,0,19,.6,[.95,.45],i%2?1:-1);if(r.parte!==null){s+=r.parte;n++;}}return s/n;};
const pd=parte(50),pf=parte(99);
assert.ok(pd>pf+.05,`si muove dopo ${pf.toFixed(3)} s con 99, ${pd.toFixed(3)} s con 50`);
console.log(`PASS portiere v1.63: reazione ${tempi.map(t=>t.toFixed(2)).join(' → ')} s da Riflessi 50 a 99; tiro perfetto parato ${Math.round(perfetto*100)}% dal migliore; vicino al palo 50: ${Math.round(debole*100)}%, 99: ${Math.round(forte*100)}%`);
