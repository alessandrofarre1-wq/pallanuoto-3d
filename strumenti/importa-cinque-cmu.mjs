// node strumenti/importa-cinque-cmu.mjs /percorso/cartella-di-lavoro
// I BVH presenti nella cartella vengono riusati dopo il controllo SHA-256.
// Le due tracce di ogni acquisizione condividono origine, assi e tempo.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Quaternion, Vector3 } from 'three';
import { BVHLoader } from 'three/addons/loaders/BVHLoader.js';

const directory = process.argv[2];
if (!directory) throw new Error('Indicare una cartella di lavoro per BVH e dati mondo.');
await mkdir(directory, { recursive:true });
const revisione = '09a07f54f3bbb58797325f009282d0b2048a2871';
const base = 'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/'+revisione;
const impronte = {
  '07_01':'f8d82ea6ed1aab0cb7d9ee680f476b65471e2322e1da84add8a8527a2cb0b9a2',
  '35_01':'91d947f840845d00054dd331cb7e5c6a0195ee56406dc43273dbdc26467bc066',
  '20_11':'61f2179bdca4f8114acdb1965f6eca872161734157aa805c81dd95d9edc13d51',
  '21_11':'99afb552558aff124574f4b1193b5e155883b05370b5fde67e5e57a0ccd00c16',
  '20_12':'dd1d085b1b2277c6f9b51f150e302f70312a71dd7893cacdd90cf916bc323977',
  '21_12':'42019633a1412b72e6ec1127e98408aa4010efb2b6d33c934932407be0b43ee7',
};
const millimetriPerUnita = 25.4/.45;
async function leggiSorgente(id) {
  const destinazione = join(directory,id+'.bvh');
  let dati;
  try { dati = await readFile(destinazione); }
  catch (e) {
    if (e.code!=='ENOENT') throw e;
    const url = base+'/data/0'+id.slice(0,2)+'/'+id+'.bvh';
    const risposta = await fetch(url);
    if (!risposta.ok) throw new Error(url+' '+risposta.status);
    dati = Buffer.from(await risposta.arrayBuffer());
  }
  assert.equal(createHash('sha256').update(dati).digest('hex'),impronte[id],id+' sorgente');
  await writeFile(destinazione,dati);
  return dati.toString('utf8');
}
function compatta(valori) {
  const dati=Buffer.alloc(valori.length*2);
  valori.forEach((v,i)=>dati.writeInt16LE(Math.round(v),i*2));
  return dati.toString('base64');
}
function esporta(dati,id) {
  const {skeleton,clip}=new BVHLoader().parse(dati), ossa=skeleton.bones;
  const giunti=ossa.map(o=>o.name==='ENDSITE'?o.parent.name+'End':o.name);
  const genitori=ossa.map(o=>ossa.indexOf(o.parent));
  const canali=new Map(clip.tracks.map(t=>[t.name,t]));
  const tempi=canali.get('Hips.position').times;
  const hz=Math.round(1/(tempi[1]-tempi[0]));
  assert.equal(hz,120);
  const p=new Vector3(), q=new Quaternion(), precedenti=ossa.map(()=>new Quaternion());
  const posizioni=[], quaternioni=[], punti=[];
  let riposo;
  for (let frame=0;frame<tempi.length;frame++) {
    for (const o of ossa) {
      if (o.name==='ENDSITE') continue;
      o.position.fromArray(canali.get(o.name+'.position').values,3*frame);
      o.quaternion.fromArray(canali.get(o.name+'.quaternion').values,4*frame);
    }
    ossa[0].updateMatrixWorld(true);
    const xyz=[], xyzw=[];
    for (const [i,o] of ossa.entries()) {
      o.getWorldPosition(p).multiplyScalar(millimetriPerUnita);
      xyz.push(p.x,p.y,p.z);
      o.getWorldQuaternion(q).normalize();
      // q e -q sono la stessa rotazione. Manteniamo il segno sullo stesso
      // emisfero fra fotogrammi consecutivi per lo slerp del retarget.
      if (q.dot(precedenti[i])<0) q.set(-q.x,-q.y,-q.z,-q.w);
      if (frame>0) precedenti[i].copy(q);
      xyzw.push(...q.toArray().map(v=>32767*v));
    }
    if (frame===0) {
      riposo={posizioni:compatta(xyz),quaternioni:compatta(xyzw)};
    } else {
      posizioni.push(...xyz);quaternioni.push(...xyzw);punti.push(xyz);
    }
  }
  return {giunti,genitori,hz,punti,attore:{id,sha256:impronte[id],posizioni:compatta(posizioni),quaternioni:compatta(quaternioni),riposo}};
}
// Il BVH descrive le ossa, non i vertici della pelle. La nocca dell'indice
// approssima il contatto fra le mani e lascia l'errore dei due rig misurabile.
function incontro(a,b) {
  const metriche=[];
  for (const latoA of ['Left','Right']) for (const latoB of ['Left','Right']) {
    const ia=a.giunti.indexOf(latoA+'HandIndex1')*3, ib=b.giunti.indexOf(latoB+'HandIndex1')*3;
    for (let i=0;i<a.punti.length;i++) {
      const pa=a.punti[i],pb=b.punti[i];
      const d=Math.hypot(pa[ia]-pb[ib],pa[ia+1]-pb[ib+1],pa[ia+2]-pb[ib+2]);
      metriche.push({frame:i,latoA,latoB,distanzaMm:Math.round(d),quotaMm:Math.round((pa[ia+1]+pb[ib+1])/2)});
    }
  }
  return metriche.reduce((a,b)=>a.distanzaMm<=b.distanzaMm?a:b);
}
for (const [take,file] of [['11','cinque-cmu-mondo.json'],['12','cinque-basso-cmu-mondo.json']]) {
  const [a,b]=await Promise.all(['20_'+take,'21_'+take].map(async id=>esporta(await leggiSorgente(id),id)));
  assert.deepEqual(a.giunti,b.giunti);
  assert.deepEqual(a.genitori,b.genitori);
  assert.equal(a.punti.length,b.punti.length);
  const dati={ schema:1, hz:a.hz, fotogrammi:a.punti.length, giunti:a.giunti, genitori:a.genitori, contatto:incontro(a,b), attori:[a.attore,b.attore] };
  await writeFile(join(directory,file),JSON.stringify(dati)+'\n');
  console.log(file, dati.fotogrammi+' pose a '+dati.hz+' Hz', dati.contatto);
}

// L'intera camminata si conserva per misurare appoggi e scegliere l'intervallo
// del ciclo nel medesimo sistema dei due saluti, senza riposizionare i piedi.
for(const id of ['07_01','35_01']) {
  const a=esporta(await leggiSorgente(id),id);
  const dati={ schema:1, hz:a.hz, fotogrammi:a.punti.length, giunti:a.giunti, genitori:a.genitori, attori:[a.attore] };
  await writeFile(join(directory,'cammino-cmu-'+id+'.json'),JSON.stringify(dati)+'\n');
}
