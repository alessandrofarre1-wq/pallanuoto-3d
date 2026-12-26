// Trasferisce gli assi articolari misurati da CMU sul bind del GLB di gioco.
// Input: le tracce mondo prodotte da importa-cinque-cmu.mjs, mai dall'animatore.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { VIS } from '../src/scala-grafica.js';

const dir=process.argv[2], destinazione=process.argv[3];
if(!dir||!destinazione)throw Error('Uso: node strumenti/retarget-incontri-cmu.mjs cartella-mondo uscita.js');
const file=readFileSync(new URL('../src/grafica/modelli/pallanuotista.glb',import.meta.url));
const modello=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString());
const nodes=modello.nodes, perNome=new Map(nodes.map((n,i)=>[n.name,i]));
const genitori=new Map(nodes.flatMap((n,i)=>(n.children||[]).map(c=>[c,i])));
const v=(x=0,y=0,z=0)=>new Vector3(x,y,z),q=()=>new Quaternion();
const worldRest=new Map();
function riposo(i){
  if(worldRest.has(i))return worldRest.get(i);
  const n=nodes[i],p=genitori.has(i)?riposo(genitori.get(i)):{pos:v(),rot:q()};
  const pos=v().fromArray(n.translation||[0,0,0]).applyQuaternion(p.rot).add(p.pos);
  const rot=p.rot.clone().multiply(q().fromArray(n.rotation||[0,0,0,1]));
  const stato={pos,rot};worldRest.set(i,stato);return stato;
}
const bind=name=>riposo(perNome.get(name)),spalle=bind('upperarm_l').pos.distanceTo(bind('upperarm_r').pos);
const scalaGioco=VIS*.40/spalle;
const mappa=[
  ['pelvis','Hips'],['spine_01','LowerBack'],['spine_02','Spine'],['spine_03','Spine1'],
  ['neck_01','Neck1'],['head','Head'],
];
for(const [l,s] of [['l','Left'],['r','Right']]){
  for(const [a,b,c,d] of [
    ['clavicle','Shoulder','upperarm','Arm'],['upperarm','Arm','lowerarm','ForeArm'],
    ['lowerarm','ForeArm','hand','Hand'],['hand','Hand'],['thigh','UpLeg','calf','Leg'],
    ['calf','Leg','foot','Foot'],['foot','Foot','ball','ToeBase'],['ball','ToeBase'],
  ])mappa.push([a+'_'+l,s+b,c?c+'_'+l:null,c?s+d:null]);
}
const ossa=mappa.map(([n])=>n),indici=new Map(ossa.map((n,i)=>[n,i]));
const famiglie=mappa.map(([n])=>indici.get(nodes[genitori.get(perNome.get(n))].name)??-1);
const scalaOsso=n=>nodes[perNome.get(n)].translation||[0,0,0];
// Campioniamo sul modello, in compilazione, i vertici della pianta con i
// veri pesi e inverse bind; a runtime basta la traslazione già contenuta nella clip.
const inizioBin=28+file.readUInt32LE(12);
function accessore(i){
  const a=modello.accessors[i],b=modello.bufferViews[a.bufferView];
  const n={VEC3:3,VEC4:4,MAT4:16}[a.type],bytes={5121:1,5126:4}[a.componentType];
  const inizio=inizioBin+(b.byteOffset||0)+(a.byteOffset||0),stride=b.byteStride||n*bytes;
  return (v,k)=>bytes===1?file[inizio+v*stride+k]:file.readFloatLE(inizio+v*stride+4*k);
}
const mesh=modello.meshes[0].primitives[0],att=mesh.attributes,skin=modello.skins[0];
const posVert=accessore(att.POSITION),jVert=accessore(att.JOINTS_0),wVert=accessore(att.WEIGHTS_0);
const ibm=accessore(skin.inverseBindMatrices),inverse=skin.joints.map((_,j)=>new Matrix4().fromArray(Array.from({length:16},(_,k)=>ibm(j,k))));
const suole=[];
for(let i=0;i<modello.accessors[att.POSITION].count;i++){
  const p=v(posVert(i,0),posVert(i,1),posVert(i,2));if(p.y>.14)continue;
  const pesi=[];
  for(let k=0;k<4;k++){
    const w=wVert(i,k);if(!w)continue;
    const j=jVert(i,k),n=nodes[skin.joints[j]].name,o=indici.get(n);
    if(o===undefined)throw Error('Articolazione del piede mancante: '+n);
    pesi.push({w,o,locale:p.clone().applyMatrix4(inverse[j])});
  }
  suole.push(pesi);
}
function quotaPiuBassa(qWorld,pos){
  let y=Infinity;const p=v();
  for(const vertice of suole){
    let h=0;
    for(const {o,w,locale} of vertice)h+=w*(p.copy(locale).applyQuaternion(qWorld[o]).y+pos[o].y);
    y=Math.min(y,h);
  }
  return y;
}
const int16=s=>{const b=Buffer.from(s,'base64');return new Int16Array(b.buffer,b.byteOffset,b.length/2);};
function impacchetta(vettori){
  const b=Buffer.alloc(vettori.length*2);
  vettori.forEach((v,i)=>{if(!Number.isFinite(v)||Math.abs(v)>32767.5)throw Error('Campione non valido: '+v);b.writeInt16LE(Math.round(v),i*2);});
  return b.toString('base64');
}
const mm=v=>v.toArray().map(x=>x*1000);
function assi(primo,secondo){
  const a=primo.clone().normalize(), b=secondo.clone().addScaledVector(a,-a.dot(secondo)).normalize();
  return q().setFromRotationMatrix(new Matrix4().makeBasis(a,b,v().crossVectors(a,b)));
}
// I marker del pollice e delle nocche servono anche a trasferire il
// rollio del palmo: nel GLB il palmo neutro è frontale, nel BVH è in giù.
function campionaTraccia(mondo,attore){
  const pos=int16(attore.posizioni), rot=int16(attore.quaternioni);
  const bp=int16(attore.riposo.posizioni), bq=int16(attore.riposo.quaternioni);
  const nomi=new Map(mondo.giunti.map((n,i)=>[n,i])),N=nomi.size;
  const indice=(f,n)=>f*N+nomi.get(n);
  const P=(f,n)=>f<0?v().fromArray(bp,3*indice(0,n)).multiplyScalar(.001):v().fromArray(pos,3*indice(f,n)).multiplyScalar(.001);
  const Q=(f,n)=>q().fromArray(f<0?bq:rot,4*indice(Math.max(f,0),n)).normalize();
  const gamba=(P(-1,'LeftUpLeg').distanceTo(P(-1,'LeftLeg'))+P(-1,'LeftLeg').distanceTo(P(-1,'LeftFoot')));
  const scala=(bind('thigh_l').pos.distanceTo(bind('calf_l').pos)+bind('calf_l').pos.distanceTo(bind('foot_l').pos))*scalaGioco/gamba;
  const relative=[],risultati=[];
  const idMano=(n)=>n==='hand_l'?['Left','left','LThumbEnd']:['Right','right','RThumbEnd'];
  const campioni=Array.from({length:Math.ceil((mondo.fotogrammi-1)/2)+1},(_,i)=>Math.min(i*2,mondo.fotogrammi-1));
  for(const f of campioni){
    const world=[],giunti=[],local=[];
    for(const [i,[osso,sorgente,figlio,figlioFonte]] of mappa.entries()){
      const delta=Q(f,sorgente).multiply(Q(-1,sorgente).invert()),target=bind(osso);
      let rotazione=delta.clone().multiply(target.rot);
      if(osso==='hand_l'||osso==='hand_r'){
        const [lato,prefisso,pollice]=idMano(osso),palmo=P(f,sorgente);
        const punta=P(f,lato+'HandIndex1').sub(palmo),thumb=P(f,pollice).sub(palmo);
        const asseTarget=bind(prefisso+'HandMiddle1').pos.clone().sub(target.pos);
        const polliceTarget=bind(prefisso+'HandThumb2').pos.clone().sub(target.pos);
        rotazione=assi(punta,thumb).multiply(assi(asseTarget,polliceTarget).invert()).multiply(target.rot);
      }else if(figlio){
        const src=P(f,figlioFonte).sub(P(f,sorgente)).normalize();
        const dest=bind(figlio).pos.clone().sub(target.pos).normalize().applyQuaternion(delta);
        rotazione.premultiply(q().setFromUnitVectors(dest,src));
      }
      world.push(rotazione);
      const parent=famiglie[i];
      giunti.push(parent<0?v():v().fromArray(scalaOsso(osso)).applyQuaternion(world[parent]).add(giunti[parent]));
      const quat=parent<0?rotazione.clone():world[parent].clone().invert().multiply(rotazione);
      const old=relative[i];if(old&&old.dot(quat)<0)quat.set(-quat.x,-quat.y,-quat.z,-quat.w);
      relative[i]=quat;local.push(...quat.toArray().map(a=>a*32767));
    }
    const punto=(n,offset=v())=>{const i=indici.get(n);return offset.clone().applyQuaternion(world[i]).add(giunti[i]);};
    const radice=P(f,'Hips').multiplyScalar(scala);
    // Appoggio sulla traiettoria del piede realmente a terra. Si raccordano
    // tallone e avampiede e poi i due appoggi nell'effettivo doppio sostegno.
    const appoggi=[];
    for(const [lato,n] of [['Left','l'],['Right','r']]){
      const fSrc=P(f,lato+'Foot'),tSrc=P(f,lato+'ToeBase'),piede=punto('foot_'+n),punta=punto('ball_'+n);
      const centro=piede.clone().lerp(punta,.50),src=fSrc.clone().lerp(tSrc,.50);
      appoggi.push({delta:src.multiplyScalar(scala).sub(centro.multiplyScalar(scalaGioco)),altezza:Math.min(fSrc.y-.052,tSrc.y)});
    }
    const s=appoggi.map(a=>Math.exp(-Math.max(0,a.altezza-Math.min(...appoggi.map(z=>z.altezza)))/.035)),w=s[0]/(s[0]+s[1]);
    const piede=appoggi[1].delta.clone().lerp(appoggi[0].delta,w);
    radice.x=piede.x;radice.z=piede.z;radice.y=-quotaPiuBassa(world,giunti)*scalaGioco;
    const presa=osso=>punto(osso,v().fromArray(scalaOsso(osso==='hand_r'?'palmo_r':'palmo_l'))).multiplyScalar(scalaGioco);
    risultati.push({local,radice,mano:presa('hand_r'),guarda:v(0,0,1).applyQuaternion(world[0])});
  }
  return {id:attore.id,scala,risultati};
}
function prepara(tipo,nome){
  const raw=JSON.parse(readFileSync(join(dir,nome),'utf8')),tracce=raw.attori.map(a=>campionaTraccia(raw,a));
  const cf=Math.min(tracce[0].risultati.length-1,Math.round((raw.contatto?.frame||0)/2));
  const contatti=tracce.map(a=>{const f=a.risultati[cf];return f.radice.clone().add(f.mano);});
  const centro=contatti.reduce((t,v)=>t.add(v),v()).multiplyScalar(1/contatti.length);
  const attori=tracce.map(({id,risultati},i)=>{
    const ancoraggio=contatti[i].clone();ancoraggio.y=0;
    const deltaY=centro.y-contatti[i].y;
    const pos=[],direzioni=[],rot=[],palmi=[];
    for(const f of risultati){
      const p=f.radice.clone().sub(ancoraggio);
      pos.push(...mm(v(p.z,p.y,-p.x)));direzioni.push(Math.round(1000*f.guarda.z),Math.round(-1000*f.guarda.x));
      palmi.push(...mm(v(f.mano.z,f.mano.y,-f.mano.x)));
      rot.push(...f.local);
    }
    return {id,posizioni:impacchetta(pos),direzioni:impacchetta(direzioni),rotazioni:impacchetta(rot),palmi:impacchetta(palmi),correzioneQuota:Math.round(deltaY*1000)};
  });
  const hz=raw.hz/2,frames=tracce[0].risultati.length;
  return {tipo,hz,frames,durata:(raw.fotogrammi-1)/raw.hz,contatto:cf/hz,attori};
}
function preparaCammino(nome,inizio,fine){
  const raw=JSON.parse(readFileSync(join(dir,'cammino-cmu-'+nome+'.json'),'utf8'));
  const {risultati}=campionaTraccia(raw,raw.attori[0]);
  const fotogrammi=risultati.slice(Math.round(inizio/2),Math.round(fine/2)+1);
  const a=fotogrammi[0],b=fotogrammi.at(-1),d=b.radice.clone().sub(a.radice);
  const yaw=q().setFromAxisAngle(v(0,1,0),-Math.atan2(d.x,d.z));
  const root=[],giri=[],faccia=[],HZ=raw.hz/2;
  for(const [i,f] of fotogrammi.entries()){
    const n=fotogrammi.length-1,chiudi=Math.max(0,(i-(n-12))/12),k=chiudi*chiudi*(3-2*chiudi);
    const p=f.radice.clone().sub(a.radice).applyQuaternion(yaw);
    root.push(...mm(v(p.z,f.radice.y+(a.radice.y-b.radice.y)*k,-p.x)));
    const guarda=f.guarda.clone().applyQuaternion(yaw);
    faccia.push(1000*guarda.z,-1000*guarda.x);
    for(let o=0;o<mappa.length;o++){
      const norm=(f)=>q().fromArray(f.local,4*o).normalize(),corr=norm(b).invert().multiply(norm(a));
      const rot=norm(f).multiply(q().slerp(corr,k));
      if(o===0)rot.premultiply(yaw);
      giri.push(...rot.toArray().map(a=>a*32767));
    }
  }
  return {tipo:nome,hz:HZ,frames:fotogrammi.length,durata:(fotogrammi.length-1)/HZ,
    distanza:Math.hypot(d.x,d.z),attori:[{id:nome,posizioni:impacchetta(root),direzioni:impacchetta(faccia),rotazioni:impacchetta(giri)}]};
}
const dati={schema:1,ossa,scalaGioco,incontri:{alto:prepara('alto','cinque-cmu-mondo.json'),basso:prepara('basso','cinque-basso-cmu-mondo.json')},
  cammini:[preparaCammino('07_01',54,185),preparaCammino('35_01',75,209)]};
writeFileSync(destinazione,'// Dati generati da strumenti/retarget-incontri-cmu.mjs\nexport default '+JSON.stringify(dati)+';\n');
