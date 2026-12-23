// Quanto para il portiere, tiro per tiro (v1.63): mappa della porta per Riflessi, distanza e velocità (tests/tiro-portiere-node.mjs).
// Uso: node strumenti/sonda-parate.mjs [--n=40] [--salva=file.json] [--prova=vicino:0.2]
import fs from 'node:fs';
import { tiro } from '../tests/tiro-portiere-node.mjs';
const arg=(k,d)=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d,N=+arg('n',40);
// --prova=vicino:0.2,letturaBase:1.1 cambia un numero di PARATA_PORTIERE solo per questa misura.
const {PARATA_PORTIERE}=await import('../src/taratura.js');
for(const c of arg('prova','').split(',').filter(Boolean)){const [k,v]=c.split(':');PARATA_PORTIERE[k]=v.includes('/')?v.split('/').map(Number):+v;}
const DIST=[3,5,6.5,8],PUNTI={'angolo alto':[1.3,.72],'angolo basso':[1.3,.13],'lato':[.95,.45],'mezzo lato':[.55,.45],'centro':[0,.5]};
const out=[];
for(const rif of [50,65,78,88,96])for(const dist of DIST)for(const [v,forza] of [[19,.6],[22,.8],[25,1]])for(const [nome,punto] of Object.entries(PUNTI)){
  let par=0,toc=0,n=0,parte=[];
  for(const lato of [0,1])for(let i=0;i<N/2;i++){const r=tiro(rif,dist,lato,v,forza,punto,i%2?1:-1);par+=r.parata;toc+=r.toccata;n++;if(r.parte!==null)parte.push(r.parte);}
  out.push({rif,dist,v,nome,parate:par/n,toccate:toc/n,parte:parte.length?parte.reduce((a,b)=>a+b,0)/parte.length:null});
}
if(arg('salva'))fs.writeFileSync(arg('salva'),JSON.stringify(out));
const media=f=>{const l=out.filter(f);return (100*l.reduce((a,b)=>a+b.parate,0)/l.length).toFixed(0).padStart(4)+'%';};
const nomi=Object.keys(PUNTI),RIF=[50,65,78,88,96];
console.log('PARATE per punto della porta (portiere fermo al suo posto, nessuna finta)');
console.log('Riflessi     '+nomi.map(n=>n.padStart(13)).join(''));
for(const rif of RIF)console.log(String(rif).padEnd(13)+nomi.map(n=>media(o=>o.rif===rif&&o.nome===n).padStart(13)).join(''));
for(const [titolo,chiave,valori] of [['distanza','dist',DIST],['velocità','v',[19,22,25]]])
  for(const x of valori){console.log(`${titolo} ${x}`.padEnd(13)+nomi.map(n=>media(o=>o[chiave]===x&&o.nome===n).padStart(13)).join(''));}
console.log('tiro perfetto (angolo, 25 m/s): '+DIST.map(d=>`${d} m `+RIF.map(r=>`${r}:${media(o=>o.rif===r&&o.v===25&&o.dist===d&&o.nome.startsWith('angolo')).trim()}`).join(' ')).join(' | '));
console.log('si muove dopo (s): '+RIF.map(r=>{const l=out.filter(o=>o.rif===r&&o.parte);return `${r}: ${(l.reduce((a,b)=>a+b.parte,0)/l.length).toFixed(3)}`;}).join(' · '));
