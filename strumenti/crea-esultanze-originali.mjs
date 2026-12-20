// Tre gesti del marcatore, disegnati in metri sul rig v12. Rigenera il piccolo
// pacchetto di pose a 15 Hz. Il gioco interpola le rotazioni a ogni disegno.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { Vector3, Quaternion, Matrix4, Object3D, Euler, QuaternionKeyframeTrack, MathUtils } from 'three';
import { braccioSchiaffo, chiaviSchiaffo } from './gesto-schiaffo.mjs';
import base from '../src/grafica/dati/esultanze-v12.js';

const durata=3;
const v=(x=0,y=0,z=0)=>new Vector3(x,y,z), q=()=>new Quaternion();
const avanti=v(1), alto=v(0,1), destra=v(0,0,1), rad=MathUtils.degToRad;
const raw=fs.readFileSync(new URL('../dati-sorgente/modelli/pallanuotista-v12/player_pool_celebrations_anim.glb',import.meta.url));
const jsonBytes=raw.readUInt32LE(12), gltf=JSON.parse(raw.toString('utf8',20,20+jsonBytes)), bin=raw.subarray(28+jsonBytes);
const nodi=gltf.nodes.map(n=>{
  const o=new Object3D(); o.name=n.name;
  if(n.matrix)new Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);
  else{
    o.position.fromArray(n.translation||[0,0,0]); o.quaternion.fromArray(n.rotation||[0,0,0,1]); o.scale.fromArray(n.scale||[1,1,1]);
  }
  return o;
});
gltf.nodes.forEach((n,i)=>n.children?.forEach(j=>nodi[i].add(nodi[j])));
const osso=Object.fromEntries(nodi.map(n=>[n.name,n]));
const p=n=>osso[n].getWorldPosition(v());
const mezzoSpalle=p('rightArm').add(p('leftArm')).multiplyScalar(.5);
const lato=p('rightArm').sub(p('leftArm'));lato.y=0;lato.normalize();
const fronte=alto.clone().cross(lato).normalize(), basi=new Matrix4().makeBasis(fronte,alto,lato).transpose();
const orientamento=q().setFromRotationMatrix(basi);
const coordinate=n=>p(n).sub(mezzoSpalle).applyQuaternion(orientamento);
const nomi=base.bones.map(b=>b.source);
const bind=Object.fromEntries(nomi.map(n=>[n,coordinate(n)]));
const bindMondo=Object.fromEntries(nomi.map(n=>[n,osso[n].getWorldQuaternion(q()).invert()]));
const nomeSorgente=Object.fromEntries(base.bones.map(b=>[b.target,b.source]));
function frame(asse,riferimento){
  const x=asse.clone().normalize(), y=riferimento.clone().addScaledVector(x,-x.dot(riferimento)).normalize();
  if(y.lengthSq()<.99)throw new Error('Assi anatomici coincidenti');
  return q().setFromRotationMatrix(new Matrix4().makeBasis(x,y,x.clone().cross(y)));
}
const riposo=Object.fromEntries(base.bones.map(b=>{
  const n=b.source, direzione=b.child?bind[nomeSorgente[b.child]].clone().sub(bind[n]):bind[n].clone().sub(bind[nomeSorgente[b.parent]]);
  return [n,frame(direzione,b.reference==='up'?alto:avanti)];
}));

// Si conserva la bicicletta di Ale: soltanto la catena bacino-ginocchia-piedi
// della sua tread_water. Le braccia, le mani e l'intenzione del busto sono nuove.
function leggi(id,numero){
  const a=gltf.accessors[id], b=gltf.bufferViews[a.bufferView], valori=[];
  if(a.componentType!==5126)throw new Error('Tipo inatteso nella clip di appoggio');
  for(let i=0;i<a.count;i++)for(let j=0;j<numero;j++)valori.push(bin.readFloatLE((b.byteOffset||0)+(a.byteOffset||0)+i*(b.byteStride||numero*4)+j*4));
  return valori;
}
const acqua=gltf.animations.find(a=>a.name==='tread_water');
const inferiore=n=>n==='hips'||/(UpLeg|Leg|Foot|ToeBase)$/.test(n);
const gambe=acqua.channels.flatMap(c=>{
  const n=nodi[c.target.node];
  if(c.target.path!=='rotation'||!inferiore(n.name))return [];
  const s=acqua.samplers[c.sampler], tempi=leggi(s.input,1);
  return [{n,ultimo:tempi.at(-1),traccia:new QuaternionKeyframeTrack(n.name,tempi,leggi(s.output,4)).createInterpolant()}];
});
function bici(t){
  for(const {n,ultimo,traccia} of gambe)n.quaternion.fromArray(traccia.evaluate(t*ultimo/durata));
  const posa={};
  for(const n of nomi.filter(inferiore)){
    const delta=orientamento.clone().multiply(osso[n].getWorldQuaternion(q())).multiply(bindMondo[n]).multiply(orientamento.clone().invert());
    posa[n]=delta.multiply(riposo[n]);
  }
  return posa;
}

// Tempi di arrivo, poi permanenza e rientro. L'ampiezza dei movimenti
// è rispetto al punto tra le spalle: x avanti, y alto, z alla destra dell'atleta.
const chiaviCuore=[
  [0,0,0,0], [.35,.30,.15,36], [.61,.75,0,104], [.88,1,1,147],
  [1.13,1,0,136], [1.46,1,1,148], [1.68,1,.97,118], [2.28,.45,.26,44], [2.8,0,0,0], [3,0,0,0],
];
// Nel portare la mano all'orecchio il polso sale in una sola arcata e
// rientra in una sola battuta. Il piccolo cenno della testa segue il braccio.
function motoOrecchio(t){
  const sale=MathUtils.smoothstep(t,.04,1.08), scende=MathUtils.smoothstep(t,1.69,2.85);
  const mano=sale*(1-scende);
  const cenno=MathUtils.smoothstep(t,.73,1.43)*(1-MathUtils.smoothstep(t,1.53,1.91));
  const quota=mano*(83-12*MathUtils.smoothstep(t,1.06,1.80));
  return [mano,cenno,quota];
}
const chiaviSquadra=[
  [0,0,0,0], [.36,.24,0,24], [.85,1,0,93], [1.12,1,0,97],
  [1.54,1,1,85], [1.86,.94,.68,75], [2.26,.62,.17,43], [2.84,0,0,0], [3,0,0,0],
];
function campiona(chiavi,t){
  if(typeof chiavi==='function')return chiavi(t);
  const i=chiavi.findIndex(k=>k[0]>=t);if(i<=0)return chiavi[0].slice(1);
  const a=chiavi[i-1], b=chiavi[i], u=(t-a[0])/(b[0]-a[0]), peso=u*u*(3-2*u);
  return a.slice(1).map((x,j)=>MathUtils.lerp(x,b[j+1],peso));
}
function postura(tipo,apertura,accento,lato){
  const s=lato==='right'?1:-1;
  const polso=v(.19,-.25,s*.39), direzione=v(.97,-.12,-s*.13), palmo=v(.03,-1,s*.10);
  const gomito=v(-.12,-.36,s*.65);
  function orientaMano(asse,faccia){
    const orientata=frame(direzione,palmo).slerp(frame(asse,faccia),apertura);
    direzione.copy(avanti).applyQuaternion(orientata); palmo.copy(alto).applyQuaternion(orientata);
  }
  let chiusa=.04;
  if(tipo==='cuore'&&s===1){
    // Il polso attraversa lo sterno e le nocche toccano il pettorale sinistro alto. Fra i colpi il gomito resta lontano
    // dal fianco, il pugno si stacca dal petto di circa dieci centimetri.
    polso.lerp(v(.325-.100*accento,-.056+.02*accento,.066-.043*accento),apertura);
    orientaMano(v(-.30,.26,-.91),v(-.81,-.32,.16));
    gomito.lerp(v(.14,-.27,.52),apertura); chiusa=MathUtils.lerp(.04,.998,apertura);
  }else if(tipo==='orecchio'&&s===1){
    // Il polso sale da fuori e arretra dietro il pad. Il gomito rimane
    // sul fianco e più basso, così il pubblico vede entrambi i segmenti.
    polso.lerp(v(-.148,.176,.258),apertura);
    polso.z+=.17*Math.sin(Math.PI*apertura);
    orientaMano(v(.71,.64,-.48),v(.58,-.26,.79));
    gomito.lerp(v(-.24,-.58,.42),apertura); chiusa=.04+.95*apertura;
  }else if(tipo==='squadra'){
    polso.lerp(v(.155+.125*accento,.035+.078*accento,s*(.727-.195*accento)),apertura);
    orientaMano(v(.24+.27*accento,.72+.08*accento,s*(.56-.99*accento)),v(.90,.02,s*(-.46+.28*accento)));
    gomito.lerp(v(-.07,-.24,s*.70),apertura); chiusa=.04+.19*apertura*accento;
  }else{
    // La mano libera rema più bassa mentre sale la spalla del gesto.
    polso.lerp(v(.20,-.26,s*.51),apertura); orientaMano(v(.91,-.16,s*.24),v(.10,-1,s*.12));
  }
  return {polso,direzione:direzione.normalize(),palmo:palmo.normalize(),gomito,chiusa};
}

// IK a due segmenti con polo del gomito esplicito: le lunghezze anatomiche
// sono quelle del modello. La pronazione segue la mano lungo l’avambraccio; il polso si limita alla flessione.
function braccio(posa,n,spalla,gesto){
  const {polso,direzione,palmo,gomito,chiusa}=gesto, u=bind[n+'Arm'].distanceTo(bind[n+'ForeArm']), f=bind[n+'ForeArm'].distanceTo(bind[n+'Hand']);
  const verso=polso.clone().sub(spalla), L=verso.length(); verso.normalize();
  if(L<=Math.abs(u-f)||L>=u+f)throw new Error('Polso fuori portata: '+n+' '+L);
  const d=(u*u-f*f+L*L)/(2*L), h=Math.sqrt(u*u-d*d);
  const polo=gomito.clone().sub(spalla);polo.addScaledVector(verso,-polo.dot(verso)).normalize();
  const e=spalla.clone().addScaledVector(verso,d).addScaledVector(polo,h);
  const omero=e.clone().sub(spalla).normalize(), radio=polso.clone().sub(e).normalize();
  const normale=omero.clone().cross(radio).normalize();
  posa[n+'Arm']=frame(omero,radio);
  const piegaGomito=normale.clone().cross(radio);
  posa[n+'Hand']=frame(direzione,palmo);
  const asseMano=q().setFromUnitVectors(direzione,radio).multiply(posa[n+'Hand']);
  posa[n+'ForeArm']=frame(radio,piegaGomito).slerp(asseMano,.85);
  // Il retarget del gioco legge la flessione tra prima e seconda falange.
  // La sua posa anatomica del pugno e del pollice funziona anche sui mancini.
  for(const dito of ['Thumb','Index','Middle','Ring','Pinky']){
    let precedente=posa[n+'Hand'];
    for(let i=1;i<=3;i++){
      const nome=n+'Hand'+dito+i;
      const flessione=i===2?14+86*chiusa:i===1?10:12;
      precedente=precedente.clone().multiply(q().setFromAxisAngle(destra,rad(flessione)));
      posa[nome]=precedente;
    }
  }
}
function rotazione(inclina,gira,annuendo){
  return q().setFromEuler(new Euler(rad(inclina),rad(gira),rad(annuendo),'YXZ'));
}
const esultanze=[
  {name:'celebrate_heart_taps',nome:'due colpi sul cuore',tipo:'cuore',chiavi:chiaviCuore},
  {name:'celebrate_listen_crowd',nome:'ascolta gli spalti',tipo:'orecchio',chiavi:motoOrecchio},
  {name:'celebrate_call_team',nome:'richiamo ai compagni',tipo:'squadra',chiavi:chiaviSquadra},
  {name:'celebrate_water_slap',nome:'due colpi alternati in acqua',tipo:'acqua',chiavi:chiaviSchiaffo},
];
function campionaOriginale({tipo,chiavi},t){
  const [a,b,su]=campiona(chiavi,t), posa=bici(t), maniMm=[];
  const giro=tipo==='acqua'?8*b:(tipo==='orecchio'?6:tipo==='cuore'?5:-3)*a, pendenza=(tipo==='orecchio'?1:tipo==='cuore'?2:0)*a;
  const cenno=tipo==='acqua'?-4.5*a:(tipo==='cuore'?-3*b:tipo==='squadra'?3*b:-1*a);
  for(const [n,peso] of [['spine',.28],['spine1',.60],['spine2',1],['neck',1.14],['head',1.3]]){
    const ascolto=tipo==='orecchio'&&(n==='neck'||n==='head')?b*(n==='head'?1:.45):0;
    const volta=rotazione(pendenza*peso+11*ascolto,giro*peso+8*ascolto,cenno*peso-2*ascolto);
    posa[n]=volta.multiply(riposo[n]);
  }
  const busto=rotazione(pendenza,giro,cenno);
  for(const lato of ['right','left']){
    posa[lato+'Shoulder']=busto.clone().multiply(riposo[lato+'Shoulder']);
    const spalla=bind[lato+'Arm'].clone();
    if(tipo==='orecchio'&&lato==='right'){
      // La scapola accompagna il gomito con una lieve protrazione e abbassamento.
      // La mano può così restare sul bordo della cuffia con l’avambraccio ascendente.
      const scapola=rotazione(2*a,15*a,0),origine=bind.rightShoulder;
      spalla.sub(origine).applyQuaternion(scapola).add(origine);
      posa.rightShoulder=busto.clone().multiply(scapola).multiply(riposo.rightShoulder);
    }
    spalla.applyQuaternion(busto);
    const gesto=tipo==='acqua'?braccioSchiaffo(t,lato):postura(tipo,a,b,lato);
    for(const punto of [gesto.polso,gesto.direzione,gesto.palmo,gesto.gomito])punto.applyQuaternion(busto);
    braccio(posa,lato,spalla,gesto);
    maniMm.push(...gesto.polso.toArray().map(x=>Math.round(x*1000)));
  }
  return {posa,su,maniMm};
}

// Il pacchetto contiene solo la clip nuova quando chiamato da un altro gesto.
// Ordine delle ossa, unità e precisione coincidono con il retarget del gioco.
export function registraGesti(voci,campionaGesto,fps=15,durataClip=3){
  const frames=Math.round(fps*durataClip)+1, clips=[], righe=[];
  for(const gesto of voci){
    const {name,nome}=gesto, offset=righe.length, maniMm=[], salitaMm=[];
    for(let i=0;i<frames;i++){
      const {posa,su,maniMm:mani}=campionaGesto(gesto,i/fps);
      maniMm.push(...mani);
      salitaMm.push(Math.round(su));
      const riga=nomi.map((n,j)=>{
        const r=posa[n].normalize();
        if(i&&r.dot(righe.at(-1)[j])<0)r.set(-r.x,-r.y,-r.z,-r.w);
        return r;
      });
      righe.push(riga);
    }
    const chiusura=Math.max(...righe[offset].map((r,j)=>r.angleTo(righe.at(-1)[j])));
    clips.push({name,nome,duration:durataClip,frames,offset,chiusuraGradi:+MathUtils.radToDeg(chiusura).toFixed(1),salitaMm,maniMm});
  }
  const bytes=Buffer.alloc(righe.length*nomi.length*8);let off=0;
  for(const riga of righe)for(const r of riga)for(const x of r.toArray()){
    bytes.writeInt16LE(Math.round(x*32767),off);off+=2;
  }
  return {fps,clips,packed:bytes.toString('base64')};
}

export {v, q, avanti, alto, frame, bici, bind, riposo, braccio, rotazione};

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const dati=registraGesti(esultanze,campionaOriginale);
  const output=new URL('../src/grafica/dati/esultanze-originali.js',import.meta.url);
  fs.writeFileSync(output,'// Generato da strumenti/crea-esultanze-originali.mjs.\nexport default '+JSON.stringify(dati)+';\n');
  console.log(dati.clips.map(c=>c.name+' '+c.frames+' pose').join(', ')+'.');
}
