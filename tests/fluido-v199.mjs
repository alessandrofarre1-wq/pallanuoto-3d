// v1.99, Ale (26/12): «togliere i "salti" e "tremori", il movimento deve essere sempre fluido». Due controlli.
// 1. I movimenti copiati dai video, come sono scritti nei dati: da un fotogramma al successivo l'altezza di spalle e bacino non va a zig-zag (prima fino a 3,7 cm
//    di media nella parata alta e 3,4 nel marcatore del centroboa: nel gioco tutto il corpo saltellava una dozzina di volte al secondo) e nemmeno le rotazioni.
// 2. Una partita vera del computer (strumenti/sonda-fluido.mjs, ITA–HUN, seme 21): quante volte al minuto testa, bacino e gomiti cambiano velocità di colpo,
//    quante volte al secondo la testa inverte il su e giù, quante volte il corpo intero gira a strappi. Accanto a ogni soglia c'è il numero della v1.98.
// Solo disegno: la partita non cambia. Uso: npm run fluido
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),G=180/Math.PI;
for(const nome of ['portiere-video','palla-video','duello-video']){
  const dati=(await import(path.join(root,'src/grafica/dati',nome+'.js'))).default,N=dati.ossa.length;
  const bytes=Uint8Array.from(atob(dati.packed),c=>c.charCodeAt(0)),vista=new DataView(bytes.buffer);
  const q=(c,f,k)=>{const o=((c.offset+f)*N+k)*8;return new THREE.Quaternion(vista.getInt16(o,true)/32767,vista.getInt16(o+2,true)/32767,vista.getInt16(o+4,true)/32767,vista.getInt16(o+6,true)/32767).normalize();};
  const ang=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.dot(b))))*G;
  for(const c of dati.clips){
    // zig-zag: quanto un fotogramma sta fuori dalla strada fra quello prima e quello dopo
    let giri=0,n=0;const alto=[0,0],picco=[0,0];
    for(let f=1;f<c.frames-1;f++){
      for(let k=0;k<N;k++){giri+=ang(q(c,f-1,k).slerp(q(c,f+1,k),.5),q(c,f,k));n++;}
      [1,4].forEach((k,j)=>{const d=Math.abs(c.orma[f*6+k]-(c.orma[(f-1)*6+k]+c.orma[(f+1)*6+k])/2);alto[j]+=d;picco[j]=Math.max(picco[j],d);});
    }
    const m=alto.map(v=>v/(c.frames-2)),g=giri/n;
    console.log(`${nome} ${c.nome}: altezza di spalle e bacino a zig-zag di ${m.map(v=>v.toFixed(1)).join(' e ')} mm (al massimo ${picco.map(v=>v.toFixed(0)).join(' e ')}), rotazioni di ${g.toFixed(2)} gradi`);
    assert.ok(Math.max(...m)<6&&Math.max(...picco)<22,`${nome} ${c.nome}: l'altezza del corpo non saltella da un fotogramma all'altro: ${m.map(v=>v.toFixed(1)).join(' e ')} mm, al massimo ${picco.map(v=>v.toFixed(0)).join(' e ')}`);
    assert.ok(g<4.6,`${nome} ${c.nome}: le giunture non tremano da un fotogramma all'altro: ${g.toFixed(2)} gradi`);
  }
}
const file=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'fluido-')),'fluido.json');
const esito=spawnSync(process.execPath,[path.join(root,'strumenti/sonda-fluido.mjs'),'120','21','--json='+file,'--eventi=0'],{cwd:root,stdio:'inherit'});
assert.equal(esito.status,0,'la sonda dei movimenti arriva in fondo');
const r=JSON.parse(fs.readFileSync(file,'utf8')),M=r.movimenti;
// [che cosa, valore, numero della v1.98 (stessa partita, 240 s), soglia]
// v2.00: soglie più strette per gomiti, ginocchia e piedi (prima 320, 130 e 75; in nuotata 330 e 60), dopo arti-lisci.js: i valori sono 69, 45, 25, 23 e 10
// v2.36: dopo corpo-liscio.js i salti forti (tre volte tanto: oltre 3 m/s in un fotogramma per testa e bacino, 9 per gomiti e ginocchia, 13,5 per mani e piedi)
// sono quasi spariti: 0,2 · 0,1 · 0,4 · 0 · 0 · 0 al minuto. Accanto alla soglia c'è il numero della v2.35 (240 s). Più strette anche le altre soglie
const righe=[
  ['salti della testa al minuto',r.salti.testa,133,30],
  ['salti del bacino al minuto',r.salti.bacino,181,60],
  ['salti dei gomiti al minuto',r.salti.gomito,508,95],
  ['salti delle ginocchia al minuto',r.salti.ginocchio,207,60],
  ['salti dei piedi al minuto',r.salti.piede,120,35],
  ...[['della testa','testa',1.1,.8],['del bacino','bacino',2,.8],['dei gomiti','gomito',3.7,1.5],['delle ginocchia','ginocchio',.8,.5],['delle mani','mano',1.4,.8],['dei piedi','piede',.2,.5]]
    .map(([chi,punto,prima,soglia])=>[`salti forti ${chi} al minuto, giocatori`,r.fortiGiocatori[punto],prima,soglia,'v2.35']),
  // v2.58: i portieri a parte. In 14 partite testa e bacino arrivano a 4,3 nella v2.57 e a 7,4 nella v2.58; con il disegno nuovo e il gioco di prima i numeri sono identici: cambiano i tiri
  ...[['della testa','testa'],['del bacino','bacino']].map(([chi,punto])=>[`salti forti ${chi} al minuto, portieri`,r.fortiPortieri[punto],4.3,12,'v2.57']),
  ['su e giù della testa al secondo',r.inversioni.testa,7.1,5.8],
  ['su e giù del bacino al secondo',r.inversioni.bacino,6.9,5.8],
  ['strappi nel giro del corpo al minuto',r.giro.strappi,34,16],
  ['giri del corpo da una parte e subito dall’altra al minuto',r.giro.rovesci,3.5,1.5],
];
// per movimento, solo se nella partita si è visto abbastanza a lungo
const mov=(nome,minuti,voci)=>{const m=M[nome];if(m&&m.minuti>=minuti)for(const [testo,valore,prima,soglia] of voci(m))righe.push([`${nome}: ${testo}`,valore,prima,soglia]);};
mov('nuoto',3,m=>[['salti del bacino al minuto',m.salti.bacino,28,40],['salti delle ginocchia al minuto',m.salti.ginocchio,104,30],['salti dei gomiti al minuto',m.salti.gomito,663,60]]);
mov('palla marca',1,m=>[['su e giù della testa al secondo',m.inversioni.testa,17.5,9.5],['salti della testa al minuto',m.salti.testa,412,45]]);
mov('duello def fianco',.3,m=>[['su e giù della testa al secondo',m.inversioni.testa,16,10.5],['salti della testa al minuto',m.salti.testa,1498,60]]);
mov('portiere scivolata',.2,m=>[['salti della testa al minuto',m.salti.testa,864,80]]);
for(const [testo,valore,prima,soglia,di='v1.98'] of righe)console.log(`${testo}: ${(+valore).toFixed(1)} (${di}: ${prima}; soglia ${soglia})`);
assert.ok(M.nuoto?.minuti>=3&&M['palla marca']?.minuti>=1,'nella partita si nuota e si marca abbastanza a lungo per misurare');
for(const [testo,valore,,soglia] of righe)assert.ok(valore<soglia,`${testo}: ${(+valore).toFixed(1)}, soglia ${soglia}`);
console.log('PASS movimenti fluidi: niente saltellamento nei dati dei video, meno salti e strappi in partita');
