// Node puro con il GLB reale. La texture viene rappresentata da un oggetto
// Three senza decodifica DOM; geometria, scheletro e tutte le clip sono reali.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { creaArbitro } from '../src/grafica/arbitro.js';

const asset=await fs.readFile(new URL('../public/modelli/arbitro.glb',import.meta.url));
const loader=new GLTFLoader();
loader.register(()=>({name:'TextureSenzaDOM',loadTexture:()=>Promise.resolve(new THREE.Texture({width:2048,height:2048}))}));
const gltf=await loader.parseAsync(asset.buffer.slice(asset.byteOffset,asset.byteOffset+asset.byteLength),'');
const nomi=['idle_watch','walk_patrol','signal_foul','signal_exclusion','signal_penalty','signal_goal_start','signal_card_yellow','signal_card_red'];
assert.deepEqual(gltf.animations.map(c=>c.name),nomi,'le8clip del modello fornito');
const hash=v=>createHash('sha256').update(v).digest('hex');
function fonte(){
  const nodi=[],geometrie=[],materiali=[],scheletri=[];
  gltf.scene.traverse(o=>{
    nodi.push([o.name,o.parent?.name,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray()]);
    if(o.geometry){
      const g=o.geometry;
      geometrie.push([o.name,Object.entries(g.attributes).map(([k,a])=>[k,hash(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))]),
        g.index?hash(new Uint8Array(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength)):null]);
      const m=o.material;
      materiali.push([o.name,m.uuid,m.type,m.color?.toArray(),m.emissive?.toArray(),m.map?.uuid,m.emissiveMap?.uuid,
        m.map?.image?.width,m.map?.image?.height,m.map?.colorSpace,m.map?.flipY,m.map?.repeat?.toArray(),m.map?.offset?.toArray()]);
    }
    if(o.skeleton)scheletri.push([o.name,o.skeleton.bones.map(b=>b.name),o.skeleton.boneInverses.map(m=>m.toArray())]);
  });
  return JSON.stringify({nodi,geometrie,materiali,scheletri,clip:gltf.animations.map(c=>[c.name,c.duration,
    c.tracks.map(t=>[t.name,t.getInterpolation(),hash(new Uint8Array(t.times.buffer,t.times.byteOffset,t.times.byteLength)),
      hash(new Uint8Array(t.values.buffer,t.values.byteOffset,t.values.byteLength))])])});
}
const originale=fonte(),scena=new THREE.Scene(),arbitri=[];
const crea=()=>{const a=creaArbitro(scena,gltf);arbitri.push(a);return a;};
let casi=0;
const prova=(nome,f)=>{f();casi++;};
const stato={game:Object.freeze({state:'stop',time:123}),ball:Object.freeze({x:10,z:0}),teams:Object.freeze([])};
const gioca=x=>({game:Object.freeze({state:'play',time:123}),ball:Object.freeze({x,z:0}),teams:Object.freeze([])});
const avanza=(a,secondi,s=stato)=>{for(let t=0;t<secondi-1e-9;t+=1/60)a.aggiorna(Math.min(1/60,secondi-t),s);};
const vicino=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-6,`${m}: ${a} / ${b}`);

prova('modello reale e scala',()=>{
  const a=crea(),d=a.diagnosi();
  assert.equal(d.triangoli,1984);assert.equal(d.ossa,23);assert.equal(d.mesh,3);assert.deepEqual(d.scala,[1,1,1]);
  assert.equal(a.obj.parent,scena);vicino(d.y,.30,'piedi sul bordo');vicino(d.z,-13.55,'bordo lontano');
  a.obj.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(a.obj);
  vicino(b.max.y,.30+1.8,'altezza reale');assert.ok(b.min.y>=.30&&b.min.y<.301,'piedi all’origine fornita');
  assert.equal(d.clip,'idle_watch');assert.equal(d.yaw,0);assert.deepEqual(d.clipDisponibili,nomi);
});

const squadra=Object.freeze({short:'ITA'}),p=Object.freeze({num:7,pf:3,team:squadra});
for(const [tipo,testo,n,clip] of [
  ['fallo','Fallo · Fallo in attacco · ITA #7',{p},'signal_foul'],
  ['fallo','Simulazione · ITA #7',{p},'signal_foul'],
  ['espulsione','Espulsione · ITA #7 · 3° fallo personale',{p},'signal_exclusion'],
  ['rigore','Rigore per ITA · ITA #7 · fallo di HUN #3',{p},'signal_penalty'],
  ['rigore','testo completo della cronaca',{titolo:'Rigore per ITA',p},'signal_penalty'],
  ['gol','Gol · ITA #7',{p,squadra},'signal_goal_start'],
  ['ripresa','Ripresa · Via! · inizio 2° tempo',{},'signal_goal_start'],
  ['ripresa','Via!',{},'signal_goal_start'],
  ['info','Cartellino giallo',{squadra},'signal_card_yellow'],
  ['info','Cartellino giallo · ITA · per simulazioni ripetute',{titolo:'Cartellino giallo',squadra},'signal_card_yellow'],
  ['cartellino-giallo','evento esplicito',{squadra},'signal_card_yellow'],
  ['cartellino-rosso','evento esplicito',{squadra},'signal_card_red'],
])prova(`${tipo}: ${testo}`,()=>{
  const a=crea();assert.equal(a.evento(tipo,testo,Object.freeze(n)),true);assert.equal(a.diagnosi().clip,clip);
  avanza(a,.4);assert.equal(a.diagnosi().segnale,clip);assert.ok(a.diagnosi().tempoClip>.3);
  avanza(a,2.2);assert.equal(a.diagnosi().clip,'idle_watch');assert.equal(a.diagnosi().segnale,null);
  assert.deepEqual(a.diagnosi().conteggi,{[clip]:1});vicino(a.obj.position.x,0,'segnale fermo sul posto');
});

for(const [tipo,testo] of [
  ['rigore','Serie di rigori'],['rigore','Rigore 1'],['rigore','Rigore 6 · oltranza'],
  ['rigore','Gol ai rigori'],['rigore','Rigore non trasformato'],['rigore','Rigore non eseguito'],
  ['rigore','Controfallo'],['ripresa','Ripresa dal centro'],['ripresa',"Tiro d’angolo"],
  ['info','Cartellino rosso'],['info','Espulsioni simultanee'],['info','3° fallo personale'],
  ['info','Cartellino giallo suggerito'],['avviso','Cartellino giallo'],['parata','Parata!'],
])prova(`nessun segnale improprio: ${tipo} ${testo}`,()=>{
  const a=crea();assert.equal(a.evento(tipo,testo,{p}),false);assert.equal(a.diagnosi().clip,'idle_watch');
  assert.deepEqual(a.diagnosi().conteggi,{});
});

prova('priorità e duplicati non riavviano né accodano segnali',()=>{
  const a=crea();a.evento('fallo','Fallo');avanza(a,.3);const t=a.diagnosi().tempoClip;
  assert.equal(a.evento('fallo','Fallo'),false);vicino(a.diagnosi().tempoClip,t,'duplicato non azzera la clip');
  assert.equal(a.evento('espulsione','Espulsione',{p}),true);assert.equal(a.diagnosi().clip,'signal_exclusion');
  assert.equal(a.evento('fallo','Fallo'),false);assert.equal(a.evento('rigore','Rigore per ITA'),true);
  assert.equal(a.diagnosi().clip,'signal_penalty');avanza(a,3);
  assert.equal(a.diagnosi().clip,'idle_watch');assert.deepEqual(a.diagnosi().conteggi,{signal_foul:1,signal_exclusion:1,signal_penalty:1});
});

prova('fischio finisce con game.time fermo',()=>{
  const a=crea();a.evento('fallo','Fallo');avanza(a,2.5,stato);
  assert.equal(a.diagnosi().clip,'idle_watch');assert.equal(stato.game.time,123);assert.ok(a.diagnosi().tempo>=2.49);
});

prova('fine tempo interrompe il gesto e torna verso la vasca',()=>{
  const a=crea();avanza(a,.5,gioca(10));a.evento('rigore','Rigore per ITA');avanza(a,.3);
  assert.equal(a.evento('fine','Fine 1° tempo'),true);avanza(a,.5);
  assert.equal(a.diagnosi().clip,'idle_watch');assert.equal(a.diagnosi().segnale,null);vicino(a.diagnosi().yaw,0,'fronte+Z');
});

for(const segno of [-1,1])prova(`cammino ${segno},limite e raccordo`,()=>{
  const a=crea();a.aggiorna(.1,gioca(segno*100));let d=a.diagnosi();
  vicino(d.x,segno*.14,'velocità1,4m/s');assert.equal(d.clip,'walk_patrol');assert.equal(d.cammina,true);
  assert.ok(Math.abs(d.yaw)>0&&Math.abs(d.yaw)<Math.PI/2,'rotazione raccordata');
  avanza(a,1,gioca(segno*100));vicino(a.diagnosi().yaw,segno*Math.PI/2,'guarda nella direzione di marcia');
  avanza(a,10,gioca(segno*100));d=a.diagnosi();assert.ok(Math.abs(d.x)<=11&&Math.abs(d.x)>=10.9);
  assert.equal(d.clip,'idle_watch');assert.equal(d.cammina,false);vicino(d.yaw,0,'alla sosta guarda la vasca');
  vicino(d.y,.30,'altezza durante cammino');vicino(d.z,-13.55,'nessun ingresso in acqua');
});

prova('ultimo passo conserva il verso di marcia fino alla sosta',()=>{
  const a=crea();a.aggiorna(.1,gioca(.14));const d=a.diagnosi();
  vicino(d.x,.14,'passo arriva esattamente al bersaglio');assert.equal(d.cammina,true);assert.ok(d.yaw>0,'l’ultimo passo guarda ancora nella sua direzione');
  a.aggiorna(.1,gioca(.14));assert.equal(a.diagnosi().cammina,false);assert.equal(a.diagnosi().clip,'idle_watch');
});

prova('segnale sospende cammino e riparte soltanto dopo',()=>{
  const a=crea();avanza(a,.6,gioca(10));const x=a.obj.position.x;a.evento('espulsione','Espulsione',{p});
  avanza(a,1,gioca(-10));vicino(a.obj.position.x,x,'non cammina mentre segnala');assert.equal(a.diagnosi().cammina,false);
  avanza(a,.5,stato);assert.equal(a.diagnosi().clip,'idle_watch');a.aggiorna(.1,gioca(-10));
  assert.equal(a.diagnosi().clip,'walk_patrol');assert.ok(a.obj.position.x<x);
});

prova('dt nullo conserva posa e clip per pausa/replay del chiamante',()=>{
  const a=crea();a.evento('gol','Gol');avanza(a,.4);const prima=a.diagnosi();
  for(const dt of [0,-1,NaN,Infinity])a.aggiorna(dt,gioca(9));assert.deepEqual(a.diagnosi(),prima);
});

for(const colore of ['yellow','red'])prova(`carta ${colore} visibile solo nel suo gesto`,()=>{
  const a=crea(),carta=a.obj.getObjectByName('card_'+colore),altra=a.obj.getObjectByName('card_'+(colore==='yellow'?'red':'yellow'));
  assert.ok(carta.scale.x<.001);a.evento(colore==='yellow'?'cartellino-giallo':'cartellino-rosso','evento esplicito');
  let visibile=false;for(let i=0;i<150;i++){a.aggiorna(1/60,stato);visibile ||= carta.scale.x>.1;assert.ok(altra.scale.x<.001);}
  assert.ok(visibile,'la clip fornita mostra la carta');assert.ok(carta.scale.x<.001,'la carta torna nascosta');
});

prova('scheletro indipendente e fonte immutabile',()=>{
  const a=crea(),b=crea();a.evento('cartellino-rosso','evento esplicito');avanza(a,.7);avanza(b,.7);
  const ossaFonte=gltf.scene.getObjectByName('RightArm'),ossoA=a.obj.getObjectByName('RightArm'),ossoB=b.obj.getObjectByName('RightArm');
  assert.notEqual(ossoA,ossaFonte);assert.notEqual(ossoA,ossoB);assert.ok(ossoA.quaternion.angleTo(ossoB.quaternion)>.05);
  assert.equal(fonte(),originale,'TRS/gerarchie,texture/materiali,geometrie/pesi,23ossa/inverse e8clip originali intatti');
});
const sorgente=await fs.readFile(new URL('../src/grafica/arbitro.js',import.meta.url),'utf8');
prova('nessun caso o import della scena',()=>assert.ok(!/Math\.random|from\s+['"]\.\/?scena\.js/.test(sorgente)));
assert.equal(stato.ball.x,10);assert.equal(stato.game.time,123);
assert.equal(fonte(),originale);
console.log(`PASS arbitro eventi v0.96: ${casi}casi Node,GLB reale1984tri/23ossa/8clip,eventi/one-shot/cammino/carte e fonte immutata`);
