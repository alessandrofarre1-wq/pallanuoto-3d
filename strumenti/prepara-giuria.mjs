// Costruisce i tre ufficiali seduti dagli adulti del pacchetto del progetto.
// Eseguire con "node strumenti/prepara-giuria.mjs" dalla copia di lavoro.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { Document, NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import * as T from 'three';

const archivio=new URL('../dati-sorgente/spectator_crowd_complete.zip',import.meta.url).pathname;
const uscita=new URL('../public/modelli/giuria.glb',import.meta.url);
const io=new NodeIO(),v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const posizione=osso=>osso.getWorldPosition(v());
const sorgenti=[
  'referees/referee_man.glb','referees/referee_woman.glb',
  'characters/hawaiian_shirt/hawaiian_shirt_fan.glb',
];
async function leggi(percorso){
  const dati=execFileSync('unzip',['-p',archivio,'spectator_crowd/'+percorso],{maxBuffer:10_000_000});
  const doc=await io.readBinary(dati),r=doc.getRoot();
  const mesh=r.listNodes().find(n=>n.getMesh()?.getName()==='char1');
  const geo=mesh.getMesh().listPrimitives()[0],skin=mesh.getSkin();
  const ossa={},gerarchia=new T.Group();
  function visita(n,genitore){
    const o=new T.Object3D();o.name=n.getName();
    o.position.fromArray(n.getTranslation());o.quaternion.fromArray(n.getRotation());o.scale.fromArray(n.getScale());
    genitore.add(o);ossa[o.name]=o;
    for(const c of n.listChildren())visita(c,o);
  }
  r.listScenes()[0].listChildren().forEach(n=>visita(n,gerarchia));gerarchia.updateMatrixWorld(true);
  const inverse=skin.getInverseBindMatrices(),giunti=skin.listJoints().map((n,i)=>({
    nome:n.getName(),osso:ossa[n.getName()],inversa:new T.Matrix4().fromArray(inverse.getElement(i,[])),
  }));
  return {geo,ossa,giunti,gerarchia,texture:geo.getMaterial().getEmissiveTexture().getImage()};
}
const [uomo,donna,anziano]=await Promise.all(sorgenti.map(leggi));
function orienta(osso,verso,desiderato){
  const delta=new T.Quaternion().setFromUnitVectors(verso.normalize(),desiderato.normalize());
  const mondo=osso.getWorldQuaternion(new T.Quaternion()).premultiply(delta);
  osso.quaternion.copy(osso.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(mondo));
  osso.updateWorldMatrix(true,true);
}
function punta(osso,figlio,meta){
  const pos=posizione(osso);
  orienta(osso,posizione(figlio).sub(pos),meta.clone().sub(pos));
}
function piega(osso,giunto,fine,meta,polo){
  const a=posizione(osso),b=posizione(giunto),c=posizione(fine);
  const asse=meta.clone().sub(a).normalize(),l1=a.distanceTo(b),l2=b.distanceTo(c);
  const d=T.MathUtils.clamp(a.distanceTo(meta),Math.abs(l1-l2)+.001,l1+l2-.001);
  const proiezione=(l1*l1-l2*l2+d*d)/(2*d);
  const perpendicolare=polo.clone().sub(a);perpendicolare.addScaledVector(asse,-perpendicolare.dot(asse)).normalize();
  const cerniera=a.clone().addScaledVector(asse,proiezione).addScaledVector(perpendicolare,Math.sqrt(Math.max(0,l1*l1-proiezione*proiezione)));
  punta(osso,giunto,cerniera);punta(giunto,fine,meta);
}
function orientamentoMano(modello,lato){
  const g=modello.geo,polso=posizione(modello.ossa[lato+'Hand']),osso=modello.giunti.findIndex(j=>j.nome===lato+'Hand');
  const pos=g.getAttribute('POSITION'),ji=g.getAttribute('JOINTS_0'),we=g.getAttribute('WEIGHTS_0'),punti=[];
  for(let i=0;i<pos.getCount();i++){
    const j=ji.getElement(i,[]).indexOf(osso);if(j<0||we.getElement(i,[])[j]<.60)continue;
    const d=v().fromArray(pos.getElement(i,[])).sub(polso);
    punti.push(d);
  }
  punti.sort((a,b)=>b.lengthSq()-a.lengthSq());
  const dita=punti.slice(0,Math.max(3,Math.floor(punti.length*.15))).reduce((somma,p)=>somma.add(p),v()).normalize();
  const a=v().crossVectors(dita,v(0,0,1)).normalize(),b=v().crossVectors(dita,a);
  const centro=punti.reduce((s,p)=>s.add(p),v()).multiplyScalar(1/punti.length);
  let xx=0,yy=0,xy=0;
  for(const p of punti){
    const d=p.clone().sub(centro),x=d.dot(a),y=d.dot(b);
    xx+=x*x;yy+=y*y;xy+=x*y;
  }
  const ang=.5*Math.atan2(2*xy,xx-yy);
  const larghezza=a.multiplyScalar(Math.cos(ang)).addScaledVector(b,Math.sin(ang));
  const palmo=v().crossVectors(dita,larghezza).normalize();
  if(palmo.x*(lato==='Right'?1:-1)<0)palmo.negate();
  const inv=modello.ossa[lato+'Hand'].getWorldQuaternion(new T.Quaternion()).invert();
  return {dita:dita.applyQuaternion(inv),palmo:palmo.applyQuaternion(inv)};
}
const figure=[
  {x:-1,scala:1,busto:.125,viso:[.28,.15],polsi:[[-.19,1.154,.302],[.145,1.122,.335]]},
  {x:0,scala:1,busto:.10,viso:[.09,-.095],polsi:[[-.15,1.125,.32],[.14,1.13,.33]]},
  {x:1,scala:.955,busto:.12,viso:[.055,-.24],polsi:[[-.125,1.186,.31],[.187,1.181,.327]]},
];
function posa(modello,cfg){
  const O=modello.ossa,rig=modello.gerarchia;
  const mani={};
  for(const lato of ['Right','Left']){
    mani[lato]=orientamentoMano(modello,lato);
  }
  const testaRiposo=O.Head.matrixWorld.clone(), h=posizione(O.Hips);
  rig.scale.setScalar(cfg.scala);rig.position.set(cfg.x-h.x*cfg.scala,.91-h.y*cfg.scala,-.035-h.z*cfg.scala);rig.updateMatrixWorld(true);
  const rot=(osso,q)=>{
    const mondo=osso.getWorldQuaternion(new T.Quaternion()).premultiply(q);
    osso.quaternion.copy(osso.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(mondo));
    osso.updateWorldMatrix(true,true);
  };
  rot(O.Spine02,new T.Quaternion().setFromEuler(new T.Euler(cfg.busto,0,0)));
  rot(O.neck,new T.Quaternion().setFromEuler(new T.Euler(cfg.viso[0],cfg.viso[1],0,'YXZ')));
  for(const [i,lato] of ['Right','Left'].entries()){
    const s=i?1:-1, coscia=O[lato+'UpLeg'],ginocchio=O[lato+'Leg'],piede=O[lato+'Foot'],puntaPiede=O[lato+'ToeBase'];
    const zPiede=(i?.235:.305)+(cfg.x===0?.025:0);
    const prova=posizione(piede),puntaPrima=posizione(puntaPiede);
    const caviglia=cfg.x===0?.428:cfg.x===1?.448:.454;
    piega(coscia,ginocchio,piede,v(cfg.x+s*.14,caviglia,zPiede),v(cfg.x+s*.19,.80,.52));
    punta(piede,puntaPiede,posizione(piede).add(v(s*.018,-Math.abs(puntaPrima.y-prova.y),.15)));
    const spalla=O[lato+'Arm'],gomito=O[lato+'ForeArm'],polso=O[lato+'Hand'];
    const [x,y,z]=cfg.polsi[i];
    piega(spalla,gomito,polso,v(cfg.x+x,y,z),v(cfg.x+s*.33,1.025,.13));
    const direzione=cfg.x===-1?v(i?-.50:.50,i?-.12:-.24,.85).normalize():v(-s*.10,-.13,1).normalize();
    const {dita,palmo}=mani[lato];
    orienta(polso,dita.clone().applyQuaternion(polso.getWorldQuaternion(new T.Quaternion())),direzione.clone());
    const normale=palmo.clone().applyQuaternion(polso.getWorldQuaternion(new T.Quaternion()));
    const giu=v(cfg.x===-1&&!i?-.65:0,-1,0);
    giu.addScaledVector(direzione,-giu.dot(direzione)).normalize();
    const rollio=Math.atan2(direzione.dot(v().crossVectors(normale,giu)),normale.dot(giu));
    rot(polso,new T.Quaternion().setFromAxisAngle(direzione,rollio));
  }
  return O.Head.matrixWorld.clone().multiply(testaRiposo.invert());
}
function vertici(modello,indiceAtlante,trasforma){
  const {geo,giunti}=modello,p=geo.getAttribute('POSITION'),n=geo.getAttribute('NORMAL'),uv=geo.getAttribute('TEXCOORD_0');
  const pesi=geo.getAttribute('WEIGHTS_0'),joints=geo.getAttribute('JOINTS_0');
  const matrici=giunti.map(j=>new T.Matrix4().multiplyMatrices(j.osso.matrixWorld,j.inversa));
  const normali=matrici.map(m=>new T.Matrix3().getNormalMatrix(m));
  return Array.from({length:p.getCount()},(_,i)=>{
    const sorgente=v().fromArray(p.getElement(i,[])),norm=v().fromArray(n.getElement(i,[])),tex=uv.getElement(i,[]);
    const pos=v(),nor=v(),w=pesi.getElement(i,[]),j=joints.getElement(i,[]);
    if(trasforma)trasforma(sorgente,norm,pos,nor);
    else for(let k=0;k<4;k++)if(w[k]>0){
      pos.addScaledVector(sorgente.clone().applyMatrix4(matrici[j[k]]),w[k]);
      nor.addScaledVector(norm.clone().applyMatrix3(normali[j[k]]),w[k]);
    }
    const margin=1/1024, lato=.5-2*margin;
    return {y:sorgente.y,pos,nor:nor.normalize(),uv:[(indiceAtlante%2)*.5+margin+tex[0]*lato,Math.floor(indiceAtlante/2)*.5+margin+tex[1]*lato]};
  });
}
// Taglio geometrico nel collo, appena sotto il colletto, con UV/normali interpolate.
function parziale(vert,indici,taglio,segno){
  const risultato=[],tri=[],cache=new Map();
  for(let i=0;i<indici.length;i+=3){
    const poligono=[];
    for(let k=0;k<3;k++){
      const a=vert[indici[i+k]],b=vert[indici[i+(k+1)%3]],da=(a.y-taglio)*segno,db=(b.y-taglio)*segno;
      if(da>=0)poligono.push(a);
      if(da*db<0){
        const t=da/(da-db);
        poligono.push({pos:a.pos.clone().lerp(b.pos,t),nor:a.nor.clone().lerp(b.nor,t).normalize(),uv:a.uv.map((n,k)=>n+(b.uv[k]-n)*t)});
      }
    }
    if(poligono.length<3)continue;
    const ids=poligono.map(p=>{
      const key=[...p.pos.toArray(),...p.uv].map(x=>x.toFixed(5)).join(',');
      if(!cache.has(key)){cache.set(key,risultato.length);risultato.push(p);}
      return cache.get(key);
    });
    for(let k=2;k<ids.length;k++)tri.push(ids[0],ids[k-1],ids[k]);
  }
  return {vert:risultato,indici:tri};
}
const iscritti=[],teste=[];
function presaPenna(modello,vert){
  const polso=posizione(modello.ossa.RightHand),asse=v(.50,-.24,.85).normalize();
  const normale=v(-.65,-1,0).addScaledVector(asse,-v(-.65,-1,0).dot(asse)).normalize();
  const lato=v().crossVectors(asse,normale).normalize();
  const iMano=modello.giunti.findIndex(j=>j.nome==='RightHand'),g=modello.geo;
  const perno=v(-1.13,1.138,.422).sub(polso);
  const tPenna=perno.dot(asse),lPenna=perno.dot(lato),nPenna=perno.dot(normale);
  const normali=new Map();
  for(const [i,p] of vert.entries()){
    const giunto=g.getAttribute('JOINTS_0').getElement(i,[]).indexOf(iMano);
    if(giunto<0 || g.getAttribute('WEIGHTS_0').getElement(i,[])[giunto]<.5)continue;
    const relativo=p.pos.clone().sub(polso);
    const t=relativo.dot(asse),l=relativo.dot(lato),n=relativo.dot(normale);
    // Il pollice si oppone all'indice sull'impugnatura; le altre tre dita
    // si ripiegano verso il palmo e il mignolo sfiora il foglio.
    const chiudi=T.MathUtils.smoothstep(t,.054,.202);
    if(chiudi===0)continue;
    const ripiegate=1-T.MathUtils.smoothstep(l,-.035,.030);
    const fine=tPenna-.032*ripiegate;
    p.pos.addScaledVector(asse,(Math.min(t,fine)-t)*chiudi);
    p.pos.addScaledVector(lato,(lPenna+.18*l-.024*ripiegate-l)*chiudi);
    p.pos.addScaledVector(normale,(nPenna+.32*n+.018*ripiegate-n)*chiudi);
    p.pos.y=Math.max(p.pos.y,1.094);
    normali.set(i,v());
  }
  const indici=modello.geo.getIndices().getArray();
  for(let i=0;i<indici.length;i+=3){
    const [a,b,c]=indici.subarray(i,i+3);
    if(!normali.has(a)&&!normali.has(b)&&!normali.has(c))continue;
    const faccia=v().crossVectors(v().subVectors(vert[b].pos,vert[a].pos),v().subVectors(vert[c].pos,vert[a].pos));
    for(const j of [a,b,c])normali.get(j)?.add(faccia);
  }
  for(const [i,n] of normali)if(n.lengthSq()>1e-14)vert[i].nor.copy(n.normalize());
}
for(const [i,cfg] of figure.entries()){
  const m=i===0?uomo:i===1?donna:await leggi(sorgenti[0]);
  const testaPosata=posa(m,cfg),vert=vertici(m,i===1?1:0),indici=m.geo.getIndices().getArray();
  if(i===0)presaPenna(m,vert);
  if(i<2)iscritti.push({vert,indici});
  else {
    iscritti.push(parziale(vert,indici,1.398,-1));
    const origine=posizione(anziano.ossa.Head);
    const testa=v(0,1.446,-.091);
    const mh=new T.Matrix3().getNormalMatrix(testaPosata);
    const volto=vertici(anziano,2,(p,n,pos,nor)=>{
      pos.copy(p);nor.copy(n);
      // Tolta la tesa, la superficie superiore chiude il capo all'attaccatura
      // dei capelli. Guance, montatura, barba e profilo del viso sono originali.
      const k=T.MathUtils.smoothstep(p.y,1.48,1.548);
      if(k>0){
        const x=p.x/.151,z=(p.z+.012)/.160,angolo=Math.atan2(z,x);
        const h=T.MathUtils.clamp((p.y-1.506)/.246,0,1);
        const r=Math.sqrt(1-h*h)*(.966+.026*Math.min(1.55,Math.hypot(x,z)));
        pos.lerp(v(.151*r*Math.cos(angolo),p.y-.055*h*h,-.012+.160*r*Math.sin(angolo)),k);
        nor.lerp(v(r*Math.cos(angolo),h*.81,r*Math.sin(angolo)).normalize(),k).normalize();
      }
      pos.sub(origine).multiplyScalar(.92).add(testa).applyMatrix4(testaPosata);nor.applyMatrix3(mh);
    });
    iscritti.push(parziale(volto,anziano.geo.getIndices().getArray(),origine.y-.058,1));
  }
  const centro=posizione(m.ossa.Head).lerp(posizione(m.ossa.head_end),.51);
  teste.push(centro.toArray().map(x=>+x.toFixed(4)));
}
const lato=1024, pannelli=[];
function capelliGrigi(data,info){
  const g=anziano.geo,indici=g.getIndices().getArray(),pos=g.getAttribute('POSITION'),uv=g.getAttribute('TEXCOORD_0');
  for(let i=0;i<indici.length;i+=3){
    const vert=Array.from(indici.slice(i,i+3)),p=vert.map(j=>pos.getElement(j,[]));
    if(Math.max(...p.map(v=>v[1]))<1.48)continue;
    const t=vert.map(j=>uv.getElement(j,[]).map(n=>n*info.width-.5)),[[ax,ay],[bx,by],[cx,cy]]=t;
    const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(det)<.00001)continue;
    for(let y=Math.max(0,Math.floor(Math.min(ay,by,cy)));y<=Math.min(info.height-1,Math.ceil(Math.max(ay,by,cy)));y++){
      for(let x=Math.max(0,Math.floor(Math.min(ax,bx,cx)));x<=Math.min(info.width-1,Math.ceil(Math.max(ax,bx,cx)));x++){
        const a=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det,b=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det,c=1-a-b;
        if(Math.min(a,b,c)<-.018)continue;
        const [px,h,pz]=p[0].map((n,j)=>a*n+b*p[1][j]+c*p[2][j]);
        const off=(y*info.width+x)*info.channels;
        const fronte=T.MathUtils.smoothstep(pz,-.055,.15),attaccatura=1.485+.132*fronte-.020*Math.min(1,Math.abs(px)/.15);
        if(h<1.48 || h<attaccatura && !(data[off+1]>data[off]*1.05 && data[off+1]>data[off+2]))continue;
        const ang=Math.atan2(px,pz+.012),ciocche=Math.sin(105*ang+55*h+2.6*Math.sin(5*ang));
        const grigio=118+8*Math.sin(13*ang+21*h)+6*ciocche;
        const tempie=T.MathUtils.smoothstep(Math.abs(px),.091,.139),nuca=1-T.MathUtils.smoothstep(pz,-.14,-.035);
        const q=T.MathUtils.smoothstep(h,attaccatura-.005,attaccatura+.008)*Math.max(
          tempie*(1-T.MathUtils.smoothstep(h,1.575,1.665)),nuca*(1-T.MathUtils.smoothstep(h,1.64,1.72)));
        const luce=10*T.MathUtils.smoothstep(h,1.52,1.70);
        for(const [j,colore] of [(193+luce)*(1-q)+grigio*q,(138+luce)*(1-q)+(grigio+1)*q,(110+luce)*(1-q)+(grigio+3)*q].entries())
          data[off+j]=Math.round(colore);
      }
    }
  }
}
for(const [i,modello] of [uomo,donna,anziano].entries()){
  const {data,info}=await sharp(modello.texture).resize(lato,lato).removeAlpha().raw().toBuffer({resolveWithObject:true});
  if(i===2)capelliGrigi(data,info);
  for(let off=0;off<data.length;off+=info.channels){
    const r=data[off],g=data[off+1],b=data[off+2];
    if(b>r*1.6 && b>g*1.18){
      // La tinta resta più scura all'interno delle pieghe e sull'orlo.
      const tessuto=Math.min(245,44+1.00*b),mix=T.MathUtils.smoothstep(b-r,34,90);
      for(const [canale,tinta] of [tessuto*.94,tessuto*.975,tessuto].entries())data[off+canale]=Math.round(data[off+canale]*(1-mix)+tinta*mix);
    }
  }
  const pannello=await sharp(data,{raw:info}).resize(lato-4,lato-4)
    .extend({top:2,bottom:2,left:2,right:2,extendWith:'copy'}).png().toBuffer();
  pannelli.push({input:pannello,left:i%2*lato,top:Math.floor(i/2)*lato});
}
const atlante=await sharp({create:{width:lato*2,height:lato*2,channels:3,background:'#939da5'}})
  .composite(pannelli).jpeg({quality:86,chromaSubsampling:'4:4:4'}).toBuffer();

const doc=new Document(),buffer=doc.createBuffer(),scena=doc.createScene('Giuria');
const texture=doc.createTexture('Tre volti e divise').setImage(atlante).setMimeType('image/jpeg');
const materiale=doc.createMaterial('Divise, incarnato e calzature').setBaseColorTexture(texture).setMetallicFactor(0).setRoughnessFactor(.83);
const pos=[],nor=[],uv=[],tri=[];
for(const pezzo of iscritti){
  const base=pos.length/3;
  for(const p of pezzo.vert){pos.push(...p.pos.toArray());nor.push(...p.nor.toArray());uv.push(...p.uv);}
  for(const x of pezzo.indici)tri.push(x+base);
}
const posizioni=Float32Array.from(pos),facce=Uint32Array.from(tri),attributi=new Float32Array(posizioni.length/3*5);
for(let i=0;i<posizioni.length/3;i++)attributi.set([...nor.slice(3*i,3*i+3),...uv.slice(2*i,2*i+2)],5*i);
await MeshoptSimplifier.ready;
for(const [livello,budget] of Object.entries({vicino:8000,medio:2600,lontano:740})){
  const [indice]=MeshoptSimplifier.simplifyWithAttributes(facce,posizioni,3,attributi,5,[.08,.08,.08,.23,.23],null,budget*3,.22,['RegularizeLight','Prune']);
  assert.ok(indice.length/3<=budget && indice.length/3>=budget*.95,'Livello di dettaglio entro il budget previsto');
  const compatti=[],mappa=new Map(),pp=[],nn=[],tt=[];
  for(const v of indice){
    if(!mappa.has(v)){
      mappa.set(v,mappa.size);pp.push(...pos.slice(v*3,v*3+3));nn.push(...nor.slice(v*3,v*3+3));tt.push(...uv.slice(v*2,v*2+2));
    }
    compatti.push(mappa.get(v));
  }
  const accesso=(tipo,dati)=>doc.createAccessor().setBuffer(buffer).setType(tipo).setArray(dati);
  const prim=doc.createPrimitive().setMaterial(materiale).setIndices(accesso('SCALAR',Uint16Array.from(compatti)))
    .setAttribute('POSITION',accesso('VEC3',Float32Array.from(pp))).setAttribute('NORMAL',accesso('VEC3',Float32Array.from(nn)))
    .setAttribute('TEXCOORD_0',accesso('VEC2',Float32Array.from(tt)));
  scena.addChild(doc.createNode(livello).setMesh(doc.createMesh(livello).addPrimitive(prim)));
  console.log(livello,indice.length/3,'triangoli');
}
scena.setExtras({teste,sorgenti});await fs.writeFile(uscita,await io.writeBinary(doc));
console.log('Teste dal centro delle sedie:',JSON.stringify(teste));
