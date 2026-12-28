// Misure dei tratti del viso sul GLB finale nel sistema testa/calotta.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { Matrix4, Vector3 } from 'three';

const io=new NodeIO();
const carica=p=>io.read(fileURLToPath(new URL('../'+p,import.meta.url)));
const atleta=(await carica('src/grafica/modelli/pallanuotista.glb')).getRoot();
const origine=atleta.listMeshes()[0].listPrimitives()[0];
const modello=await carica('public/modelli/panchina-atleta.glb');
const corpo=modello.getRoot().listMeshes().find(m=>m.getName()==='atleta_vicino');
const prim=corpo.listPrimitives()[0];
const riposo=origine.getAttribute('POSITION').getArray(),base=prim.getAttribute('POSITION').getArray();
// Il materiale interpola la forma nello spazio originale anche dopo che il
// corpo si è seduto. I due LOD e gli accappatoi richiedono lo stesso riferimento.
for(const mesh of modello.getRoot().listMeshes()){
  const parte=mesh.listPrimitives()[0],anatomia=parte.getAttribute('_RIPOSO');
  assert.equal(anatomia.getCount(),parte.getAttribute('POSITION').getCount(),mesh.getName());
  assert.ok(anatomia.getNormalized() && anatomia.getArray() instanceof Int16Array,mesh.getName());
  if(mesh.getName().startsWith('atleta_')){
    const basi=mesh.getExtras().basiForma;
    assert.equal(basi.length,1+parte.listTargets().length);
    for(const coppia of basi)for(const m of coppia){
      assert.equal(m.length,9);
      const assi=[0,3,6].map(k=>new Vector3().fromArray(m,k));
      assert.ok(Math.abs(assi[0].clone().cross(assi[1]).dot(assi[2])-1)<.0001,'Base anatomica destrorsa');
    }
  }
}
// Le due versioni del corpo e della veste conservano un anello di vertici
// ai fianchi: il tessuto deve avere margine anche quando le cosce si piegano.
function larghezzeInVita(mesh){
  const pt=mesh.listPrimitives()[0],bind=pt.getAttribute('_RIPOSO').getArray(),base=pt.getAttribute('POSITION').getArray();
  const lati=[];
  for(let i=0;i<bind.length;i+=3){
    const x=bind[i]*2/32767,y=bind[i+1]*2/32767,z=bind[i+2]*2/32767;
    if(Math.abs(x)<.31&&Math.abs(z)<.11&&Math.abs(y-.93)<.06)lati.push(i);
  }
  assert.ok(lati.length>=6,mesh.getName()+' deve avere vertici sui fianchi');
  return [null,...pt.listTargets()].map(target=>{
    const scarti=target?.getAttribute('POSITION').getArray();
    const x=lati.map(i=>base[i]+(scarti?.[i]??0));
    return Math.max(...x)-Math.min(...x);
  });
}
for(const [corpo,veste] of [['atleta_vicino','veste_vicina'],['atleta_lontano','veste_lontana']]){
  const misura=nome=>larghezzeInVita(modello.getRoot().listMeshes().find(m=>m.getName()===nome));
  const pelle=misura(corpo),spugna=misura(veste);
  assert.ok(pelle.every((larghezza,i)=>larghezza>.23&&spugna[i]>larghezza+.025),'Margine sui fianchi in tutte le pose: '+veste);
}
const anatomia=prim.getAttribute('_RIPOSO').getArray();
let erroreMetri=0;
for(let i=0;i<riposo.length;i++)erroreMetri=Math.max(erroreMetri,Math.abs(anatomia[i]*2/32767-riposo[i]));
assert.ok(erroreMetri<.00004,'La superficie originale deve corrispondere al campo entro 0,04 mm');
const punto=(v,i)=>new Vector3().fromArray(v,i*3);
const id=Array.from({length:base.length/3},(_,i)=>i);
const ancora=(x,y,z)=>id.reduce((i,j)=>{
  const p=new Vector3(x,y,z);
  return p.distanceToSquared(punto(riposo,i))<p.distanceToSquared(punto(riposo,j))?i:j;
});
const nucaS=ancora(-.11,1.65,-.07),nucaD=ancora(.11,1.65,-.07),vertice=ancora(0,1.79,-.07);
const quote=(v)=>{
  const lato=punto(v,nucaD).sub(punto(v,nucaS)).normalize();
  const centro=punto(v,nucaS).lerp(punto(v,nucaD),.5),su=punto(v,vertice).sub(centro);
  su.addScaledVector(lato,-su.dot(lato)).normalize();
  return id.map(i=>punto(v,i).sub(centro).dot(su));
};
const riposoY=quote(base);
const tratti=['sorriso_s','sorriso_d','guance_su','sopracciglia_su'].map(nome=>{
  const delta=origine.listTargets().find(t=>t.getName()===nome).getAttribute('POSITION').getArray();
  const max=Math.max(...id.map(i=>delta[3*i+1]));
  return id.filter(i=>delta[3*i+1]>.85*max);
});
const media=(v,ids)=>ids.reduce((sum,i)=>sum+v[i],0)/ids.length;
const bocca=origine.getAttribute('_BOCCA').getArray();
const dentiSopra=id.filter(i=>bocca[i]===2),dentiSotto=id.filter(i=>bocca[i]===3);
const misure=Object.fromEntries(prim.listTargets().map(t=>{
  const del=t.getAttribute('POSITION').getArray(),y=quote(base.map((v,i)=>v+del[i])).map((v,i)=>1000*(v-riposoY[i]));
  return [t.getName(),[...tratti.map(tratto=>media(y,tratto)),media(y,dentiSopra)-media(y,dentiSotto)]];
}));
for(const [nome,valori] of Object.entries(misure)){
  const [angoloS,angoloD,guance,sopracciglia]=valori;
  assert.ok(Math.min(angoloS,angoloD)>5,nome+': manca il sorriso bilaterale');
  assert.ok(guance>2&&sopracciglia>1,nome+': guance e sopracciglia ferme');
}
// Il tifoso seduto sorride quasi a bocca chiusa, mentre quello che
// stringe il pugno apre davvero la mandibola arrivando all'apice del grido.
const apertura=nome=>misure[nome][4];
assert.ok(Math.abs(apertura('esulta_seduto'))<2);
assert.ok(apertura('esulta')>apertura('prepara_pugno')+3&&apertura('esulta')<12);
const applauso=misure.battimani,aperto=misure.in_piedi;
assert.ok(applauso.every((v,i)=>Math.abs(v-aperto[i])<2),'Sorriso discontinuo durante il battimani');
console.log('Visi della panchina, sollevamento in mm (angoli sinistro/destro, guance, sopracciglia, apertura tra le arcate):',
  Object.fromEntries(Object.entries(misure).map(([nome,v])=>[nome,v.map(n=>+n.toFixed(1))])));

// Intersechiamo i triangoli originali con il piano del gomito. Gli stessi
// punti baricentrici seguono tutte le pose: la prova misura la pelle anche
// se le ossa, la calotta e la mano rimangono esattamente nella giusta sede.
const skin=atleta.listSkins()[0],indici=origine.getIndices().getArray();
function giunto(nome){
  const i=skin.listJoints().findIndex(j=>j.getName()===nome);
  const inv=new Matrix4().fromArray(skin.getInverseBindMatrices().getArray(),i*16);
  return new Vector3().setFromMatrixPosition(inv.invert());
}
function sezione(centro,asse){
  const u=new Vector3(0,1,0).cross(asse).normalize(),v=asse.clone().cross(u),anello=new Map();
  for(let f=0;f<indici.length;f+=3)for(let k=0;k<3;k++){
    const i=indici[f+k],j=indici[f+(k+1)%3];
    const a=punto(riposo,i).sub(centro),b=punto(riposo,j).sub(centro);
    if(Math.min(a.lengthSq(),b.lengthSq())>.0144)continue;
    const d=a.dot(asse),e=b.dot(asse);
    if(d*e>=0)continue;
    const t=d/(d-e),intersezione=a.lerp(b,t);
    const chiave=intersezione.toArray().map(x=>Math.round(x*1e5)).join(',');
    anello.set(chiave,{i,j,t,angolo:Math.atan2(intersezione.dot(v),intersezione.dot(u))});
  }
  assert.ok(anello.size>=14,'Numero di intersezioni sulla pelle del braccio');
  const punti=[...anello.values()].sort((a,b)=>a.angolo-b.angolo);
  return frame=>{
    const p=punti.map(({i,j,t})=>punto(frame,i).lerp(punto(frame,j),t));
    const area=new Vector3();
    p.forEach((v,i)=>area.add(new Vector3().crossVectors(v,p[(i+1)%p.length])));
    return area.length()/2;
  };
}
const fotogrammi=[base,...prim.listTargets().map(t=>{
  const delta=t.getAttribute('POSITION').getArray();
  return base.map((v,i)=>v+delta[i]);
})];
const cuciture=new Map();
for(const i of id){
  const q=punto(riposo,i),x=Math.abs(q.x);
  if(x<=.37||x>=.64||q.y<=1.25||q.y>=1.52)continue;
  const chiave=q.toArray().map(v=>Math.round(v*1e5)).join(',');
  const vicino=cuciture.get(chiave);
  if(vicino===undefined)cuciture.set(chiave,i);
  else for(const frame of fotogrammi)
    assert.ok(punto(frame,i).distanceToSquared(punto(frame,vicino))<1e-12,'Lembo della pelle separato alla cucitura del gomito');
}
for(const lato of ['l','r']){
  const gomito=giunto('lowerarm_'+lato),polso=giunto('hand_'+lato),asse=polso.clone().sub(gomito).normalize();
  for(const [zona,centro,limite] of [['gomito',gomito,.60],['polso',polso,.48]]){
    const area=sezione(centro,asse),rip=area(riposo);
    fotogrammi.forEach((frame,i)=>assert.ok(area(frame)/rip>limite,
      `${zona} ${lato}, posa ${i}: sezione ${(area(frame)/rip*100).toFixed(1)}%`));
  }
}
