// Congela quattro pose dello scheletro del pallanuotista del gioco. Le dieci
// riserve si disegnano per istanze senza dieci scheletri animati in diretta.
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { Matrix4, Object3D, Quaternion, Triangle, Vector3 } from 'three';

const file = nome => fileURLToPath(new URL('../' + nome, import.meta.url));
const io = new NodeIO();
const origine = await io.read(file('src/grafica/modelli/pallanuotista.glb'));
const accappatoio = await io.read(file('public/modelli/panchina-accappatoio.glb'));
const p = origine.getRoot().listMeshes()[0].listPrimitives()[0];
const attr = nome => p.getAttribute(nome).getArray();
const pos = attr('POSITION'), norm = attr('NORMAL'), uv = attr('TEXCOORD_0');
const skin = origine.getRoot().listSkins()[0];
const giunti = attr('JOINTS_0'), pesi = attr('WEIGHTS_0');
const nomi = ['in_piedi', 'battimani', 'esulta'];
const vertici = pos.length / 3;
const v = (x, y, z) => new Vector3(x, y, z);
const punto = (a, i) => new Vector3().fromArray(a, 3*i);
const documento = new Document(), buffer = documento.createBuffer(), scena = documento.createScene('Panchina');
const immagine = origine.getRoot().listTextures()[0].getImage();
const jpeg = await sharp(immagine).jpeg({quality:90, chromaSubsampling:'4:4:4'}).toBuffer();
const texture = documento.createTexture('Atlante originale del giocatore').setImage(jpeg).setMimeType('image/jpeg');
const materiale = documento.createMaterial('Giocatore').setBaseColorTexture(texture).setMetallicFactor(0).setRoughnessFactor(.73).setDoubleSided(true);
const access = (tipo, valori) => documento.createAccessor().setBuffer(buffer).setType(tipo).setArray(valori);
const oggetti = new Map(), leggi = nome => oggetti.get(nome);
for (const node of origine.getRoot().listNodes()) {
  const o = new Object3D();
  o.position.fromArray(node.getTranslation());
  o.quaternion.fromArray(node.getRotation());
  o.scale.fromArray(node.getScale());
  oggetti.set(node.getName(), o);
}
for (const node of origine.getRoot().listNodes()) {
  for (const figlio of node.listChildren()) leggi(node.getName()).add(leggi(figlio.getName()));
}
const root = leggi('Scheletro');
root.updateMatrixWorld(true);
const bind = new Map([...oggetti].map(([n,o])=>[n, {q:o.quaternion.clone(), p:o.position.clone()}]));
const mondo = o => o.getWorldQuaternion(new Quaternion());
const inversi = skin.getInverseBindMatrices().getArray();
const ossa = skin.listJoints().map(n=>leggi(n.getName()));
function ruotaMondo(o, rotazione) {
  o.quaternion.copy(mondo(o.parent).invert().multiply(rotazione));
  o.updateWorldMatrix(false,true);
}
function direzione(nome, figlio, verso) {
  const o=leggi(nome), f=leggi(figlio);
  const asse=f.getWorldPosition(v()).sub(o.getWorldPosition(v())).normalize();
  const giro=new Quaternion().setFromUnitVectors(asse, verso.normalize());
  ruotaMondo(o, giro.multiply(mondo(o)));
}
function mano(lato, asse, palmo) {
  const o=leggi('hand_'+lato), segno=lato==='l'?1:-1;
  const x=asse.clone().normalize().multiplyScalar(segno);
  const y=palmo.clone().cross(x).normalize(), z=x.clone().cross(y).normalize();
  ruotaMondo(o, new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z)));
}

// Le ginocchia arrivano davanti alla seduta, i palmi si guardano
// nell'applauso. Nel pugno le falangi si chiudono sulle proprie ossa.
function posa(fase) {
  for (const [nome,o] of oggetti) {
    o.position.copy(bind.get(nome).p); o.quaternion.copy(bind.get(nome).q);
  }
  root.updateMatrixWorld(true);
  const seduto=fase==='seduto', applauso=fase==='battimani', pugno=fase==='esulta';
  const anca=leggi('pelvis');
  anca.position.z+=seduto?0:.36;
  anca.position.y-=seduto?.364:0;
  leggi('spine_01').rotateX(seduto?.12:.045);
  leggi('neck_01').rotateX(seduto?-.07:-.03);
  root.updateMatrixWorld(true);
  for(const [lato,s] of [['l',1],['r',-1]]){
    const sn=nome=>nome+'_'+lato;
    const alzato=pugno&&s===-1;
    direzione(sn('thigh'),sn('calf'),seduto?v(s*.16,-.13,1):v(s*.09,-1,.08));
    direzione(sn('calf'),sn('foot'),seduto?v(s*.025,-1,-.12):v(s*.04,-1,-.05));
    ruotaMondo(leggi(sn('foot')),new Quaternion());
    let braccio, avambraccio, dita, normale;
    if(seduto){
      braccio=v(s*.34,-1,.40); avambraccio=v(-s*.40,-.74,.81);
      dita=v(-s*.30,-.45,.84); normale=v(0,-1,-.35);
    }else if(alzato){
      braccio=v(-s*.26,.90,.30); avambraccio=v(s*.10,1,-.11);
      dita=v(s*.05,.95,.18); normale=v(0,0,1);
    }else if(pugno){
      braccio=v(s*.44,-1,.35); avambraccio=v(-s*.40,-.49,.74);
      dita=v(-s*.18,-.56,.81); normale=v(-s,.0,-.08);
    }else{
      braccio=v(s*(applauso?.04:.82),-.48,1);
      avambraccio=v(-s*(applauso?1.50:.65),.9,.55);
      dita=v(-s*(applauso?.27:.1),.98,.17); normale=v(-s,0,0);
    }
    direzione(sn('upperarm'),sn('lowerarm'),braccio);
    direzione(sn('lowerarm'),sn('hand'),avambraccio);
    mano(lato,dita,normale);
    const prefisso=s===1?'leftHand':'rightHand';
    for(const dito of ['Thumb','Index','Middle','Ring','Pinky']){
      for(let j=1;j<=3;j++) {
        const q=leggi(prefisso+dito+j);
        const angolo=alzato?(dito==='Thumb'?.31:[.95,1.08,.72][j-1]):(dito==='Thumb'?.035:seduto?.13:.06);
        q.rotateX(angolo);
      }
    }
  }
  root.updateMatrixWorld(true);
  const viso=visi[['seduto',...nomi].indexOf(fase)];
  const trasformazioni=ossa.map((o,i)=>o.matrixWorld.clone().multiply(new Matrix4().fromArray(inversi,16*i)));
  const P=new Float32Array(pos.length), N=new Float32Array(pos.length);
  for(let i=0;i<vertici;i++) {
    const a=punto(viso.P,i), b=punto(viso.N,i), puntoPosa=v(), normalePosa=v();
    for(let k=0;k<4;k++) {
      const w=pesi[4*i+k]; if(w===0)continue;
      const m=trasformazioni[giunti[4*i+k]];
      puntoPosa.addScaledVector(a.clone().applyMatrix4(m),w);
      normalePosa.addScaledVector(b.clone().transformDirection(m),w);
    }
    puntoPosa.toArray(P,i*3); normalePosa.normalize().toArray(N,i*3);
  }
  // Piedi a terra in ogni posa; la stessa traslazione vale per tutto il corpo.
  let fondo=Infinity; for(let i=1;i<P.length;i+=3) fondo=Math.min(fondo,P[i]);
  for(let i=1;i<P.length;i+=3) P[i]-=fondo;
  return {P,N};
}
// Sono le stesse espressioni del viso di gara. Chi applaude sorride appena,
// chi solleva il pugno accompagna il grido con mento e sopracciglia.
const espressioni=[
  {occhi_stretti:.055,sopracciglia_su_interno:.035},
  {occhi_spalancati:.18,sopracciglia_su:.22,bocca_aperta:.09},
  {sorriso_s:.31,sorriso_d:.24,guance_su:.21,occhi_stretti:.14,bocca_aperta:.085},
  {sopracciglia_giu:.18,occhi_spalancati:.10,bocca_aperta:.23,bocca_larga:.13,sorriso_s:.10},
];
const nomiViso=origine.getRoot().listMeshes()[0].getExtras().targetNames;
const visi=espressioni.map(e=>{
  const P=pos.slice(), N=norm.slice();
  for(const [nome,peso] of Object.entries(e)){
    const target=p.listTargets()[nomiViso.indexOf(nome)];
    if(!target)throw Error('Manca espressione originale '+nome);
    const dp=target.getAttribute('POSITION').getArray(), dn=target.getAttribute('NORMAL').getArray();
    for(let i=0;i<pos.length;i++){P[i]+=dp[i]*peso;N[i]+=dn[i]*peso;}
  }
  return {P,N};
});
const pose=['seduto',...nomi].map(posa);

// Nei nodi usati sull'accappatoio il volto segue la testa Rodin originale.
// Un fit rigido su naso e tempie e' stabile anche nel cambio seduto/alzato.
const rodin=accappatoio.getRoot().listMeshes().find(m=>m.getName()==='riserva_vicina').listPrimitives()[0];
const rp=rodin.getAttribute('POSITION').getArray(), rn=rodin.listTargets().map(t=>t.getAttribute('POSITION').getArray());
function baricentro(a, zona) {
  const somma=v(); let n=0;
  for(let i=0;i<rp.length/3;i++) if(zona(punto(rp,i))) {somma.add(punto(a,i)); n++;}
  if(n<3) throw Error('Riferimento testa mancante');
  return somma.multiplyScalar(1/n);
}
function telaio(a) {
  const alto=baricentro(a,p=>p.y>1.55);
  const tempia=segno=>baricentro(a,p=>p.y>1.38&&p.y<1.46&&segno*p.x>.07);
  const sx=tempia(1), dx=tempia(-1), mezzo=sx.clone().lerp(dx,.5);
  const x=sx.sub(dx).normalize(), z=x.clone().cross(alto.clone().sub(mezzo)).normalize();
  return new Matrix4().makeBasis(x,z.clone().cross(x).normalize(),z).setPosition(mezzo);
}
const fermo=telaio(rp), matriciTesta=[new Matrix4(),...rn.map(delta=>telaio(rp.map((x,i)=>x+delta[i])).multiply(fermo.clone().invert()))];
const collo=v(.005,-.209,.17);
const teste=matriciTesta.map((m,fase)=>{
  const P=new Float32Array(pos.length), N=new Float32Array(norm.length);
  for(let i=0;i<vertici;i++) {
    // Sotto la mandibola la pelle continua fino al torace, dentro i
    // risvolti dell'accappatoio. Il profilo si stringe e rientra sotto la stoffa.
    const q=punto(visi[fase].P,i).add(collo);
    const u=Math.max(0,Math.min(1,(1.32-q.y)/.042));
    const raccordo=u*u*(3-2*u);
    // L'apertura del bavero si stringe a ±8,8 cm appena sopra y=1,28.
    // La sezione cervicale resta interna a entrambi i risvolti anche
    // visti di tre quarti. Le clavicole scendono nella veste.
    const allargamento=Math.max(0,Math.min(1,(q.y-1.22)/.062));
    const rx=.066+.010*allargamento, rz=.070+.017*allargamento;
    const asseZ=.102+.026*allargamento;
    const radiale=Math.hypot((q.x-.003)/rx,(q.z-asseZ)/rz);
    const scala=1-raccordo*(1-1/Math.max(1,radiale));
    q.x=.003+(q.x-.003)*scala;
    q.z=asseZ+(q.z-asseZ)*scala;
    const basso=Math.max(0,Math.min(1,(1.256-q.y)/.047));
    q.z-=Math.max(0,q.z-.098)*.92*basso*basso*(3-2*basso);
    q.applyMatrix4(m).toArray(P,3*i);
    punto(visi[fase].N,i).transformDirection(m).toArray(N,3*i);
  }
  return {P,N};
});
const indici=p.getIndices().getArray(), bocca=attr('_BOCCA'), zona=attr('_ZONA');
const esterni=[], testa=[], interni=[];
for(let i=0;i<indici.length;i+=3){
  const t=Array.from(indici.slice(i,i+3));
  if(t.every(k=>bocca[k]>.5)){interni.push(...t);continue;}
  esterni.push(...t);
  if(t.every(k=> {
    const y=pos[3*k+1], x=Math.abs(pos[3*k]);
    return y>1.51||(y>1.18&&x<.212);
  })) testa.push(...t);
}
const lim=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=(a,b,x)=>{const u=lim((x-a)/(b-a),0,1); return u*u*(3-2*u);};
const bandiera=new Float32Array(2*vertici), numero=new Float32Array(2*vertici), volto=new Float32Array(2*vertici);
const scuro=attr('_SCURO'), sette=attr('_NUMERO'), quota=Float32Array.from({length:vertici},(_,i)=>pos[3*i+1]);
const centro=v(-.004,1.673,-.059);
for(let i=0;i<vertici;i++){
  const q=punto(pos,i), ax=Math.abs(q.x+.004);
  let u=lim((q.x+.175)/.35,0,1); if(q.z<-.015)u=1-u;
  bandiera.set([u,lim((q.y-.83)/.19,0,1)],2*i);
  const direzione=v(.82*Math.sign(q.x+.004),.52,.22).normalize();
  const orizz=v(0,1,0).cross(direzione).normalize(),su=direzione.clone().cross(orizz);
  const radiale=q.clone().sub(centro),proiezione=radiale.dot(direzione);
  if(zona[3*i]>.2||sette[i]>.15){
    numero.set([.5+radiale.dot(orizz)/Math.max(.018,proiezione)/.95,.5+radiale.dot(su)/Math.max(.018,proiezione)/.95],2*i);
  }else numero.set([-8,-8],2*i);
  const alto=1.574+.012*smooth(.035,.06,ax);
  let barba=smooth(1.47,1.49,q.y)*(1-smooth(alto-.004,alto,q.y))*(q.z>=0)*(1-smooth(.075,.09,ax));
  barba*=1-(1-smooth(.004,.007,Math.abs(q.y-1.556)))*(1-smooth(.036,.044,ax));
  barba*=1-(1-smooth(.018,.026,ax))*smooth(1.574,1.58,q.y);
  volto.set([scuro[i],barba],2*i);
}
const compatti=(a,n,id)=>{
  const out=new Float32Array(n*id.length);
  for(let j=0;j<id.length;j++) out.set(a.subarray(id[j]*n,(id[j]+1)*n),j*n);
  return out;
};
const vincoli=new Float32Array(5*vertici);
for(let i=0;i<vertici;i++) vincoli.set([uv[2*i],uv[2*i+1],...norm.subarray(3*i,3*i+3)],5*i);
await MeshoptSimplifier.ready;
// Nel LOD distante si perdono cuciture geometriche. La trama si campiona
// dalla superficie originale per ogni faccetta, comprese le sue isole UV.
const imm = await sharp(immagine).removeAlpha().raw().toBuffer({resolveWithObject:true});
const cella=.055, griglia=new Map();
for(let i=0;i<esterni.length;i+=3){
  const k=esterni.slice(i,i+3), pt=k.map(j=>punto(pos,j)), t=new Triangle(...pt), n=t.getNormal(v());
  if(n.lengthSq()<.5)continue;
  const min=pt[0].clone().min(pt[1]).min(pt[2]).divideScalar(cella).floor();
  const max=pt[0].clone().max(pt[1]).max(pt[2]).divideScalar(cella).floor();
  for(let x=min.x-1;x<=max.x+1;x++)for(let y=min.y-1;y<=max.y+1;y++)for(let z=min.z-1;z<=max.z+1;z++){
    const c=[x,y,z].join(','); if(!griglia.has(c))griglia.set(c,[]);griglia.get(c).push({k,t,n});
  }
}
function campiona(q,n){
  const key=q.clone().divideScalar(cella).floor().toArray().join(',');
  const candidati=griglia.get(key);
  if(!candidati?.length) throw Error('Superficie di origine mancante');
  const app=v(),vicino=v(),b=v(); let minimo=Infinity,scelto;
  for(const s of candidati){
    s.t.closestPointToPoint(q,app);
    const dist=q.distanceToSquared(app)+Math.max(0,.95-s.n.dot(n))*.00017;
    if(dist<minimo){minimo=dist;scelto=s;vicino.copy(app);}
  }
  scelto.t.getBarycoord(vicino,b);
  const [a,c,d]=scelto.k;
  const u=b.x*uv[2*a]+b.y*uv[2*c]+b.z*uv[2*d], v0=b.x*uv[2*a+1]+b.y*uv[2*c+1]+b.z*uv[2*d+1];
  const {width,height,channels}=imm.info, off=(lim(Math.round(v0*(height-1)),0,height-1)*width+lim(Math.round(u*(width-1)),0,width-1))*channels;
  return imm.data.subarray(off,off+3);
}
async function atlanteLontano(nome,indice){
  const lato=12, cols=32, width=lato*cols, height=lato*Math.ceil(indice.length/3/cols);
  const pixel=Buffer.alloc(width*height*3), coord=new Float32Array(indice.length*2);
  for(let i=0;i<indice.length;i+=3){
    const j=i/3,x0=(j%cols)*lato,y0=Math.floor(j/cols)*lato,k=indice.subarray(i,i+3);
    const punti=Array.from(k,n=>punto(pos,n)), n=Array.from(k,i=>punto(norm,i));
    for(let y=0;y<lato;y++)for(let x=0;x<lato;x++){
      let v1=lim((x-1)/(lato-3),0,1),v2=lim((y-1)/(lato-3),0,1);
      const somma=Math.max(1,v1+v2);v1/=somma;v2/=somma;
      const combina=a=>a[0].clone().multiplyScalar(1-v1-v2).addScaledVector(a[1],v1).addScaledVector(a[2],v2);
      pixel.set(campiona(combina(punti),combina(n).normalize()),3*((y0+y)*width+x0+x));
    }
    const u1=(x0+1.5)/width,u2=(x0+lato-1.5)/width,v1=(y0+1.5)/height,v2=(y0+lato-1.5)/height;
    coord.set([u1,v1,u2,v1,u1,v2],2*i);
  }
  const dati=await sharp(pixel,{raw:{width,height,channels:3}}).png().toBuffer();
  const tex=documento.createTexture(nome).setImage(dati).setMimeType('image/png');
  return {coord,mat:materiale.clone().setBaseColorTexture(tex)};
}
async function costruisci(nome, selezione, forme, limite, vicino) {
  const numBocca=vicino?56:0;
  let [indice]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(selezione),pos,3,vincoli,5,
    [.35,.35,.035,.035,.035],null,3*(limite-numBocca),1,vicino?[]:['Permissive']);
  if(vicino){
    const [b]=MeshoptSimplifier.simplify(new Uint32Array(interni),pos,3,numBocca*3,1,['Permissive']);
    indice=Uint32Array.from([...indice,...b]);
  }
  const id=vicino?[...new Set(indice)]:Array.from(indice), remap=new Map(id.map((k,i)=>[k,i]));
  const texLontana=vicino?null:await atlanteLontano(nome,indice);
  const order=Uint16Array.from(indice,(k,i)=>vicino?remap.get(k):i);
  const prim=documento.createPrimitive().setMaterial(texLontana?.mat??materiale).setIndices(access('SCALAR',order));
  for(const [at,n,a] of [['POSITION',3,forme[0].P],['NORMAL',3,forme[0].N],['TEXCOORD_0',2,uv],
    ['TEXCOORD_1',2,bandiera],['_RIPOSOY',1,quota],['_BOCCA',1,bocca],['_ZONA',3,zona],['_NUMERO',1,sette],['_UVNUM',2,numero],['_VOLTO',2,volto]])
    prim.setAttribute(at,access(n===1?'SCALAR':'VEC'+n,at==='TEXCOORD_0'&&texLontana?texLontana.coord:compatti(a,n,id)));
  for(const f of forme.slice(1)) {
    const t=documento.createPrimitiveTarget();
    for(const [at,key] of [['POSITION','P'],['NORMAL','N']]){
      const delta=f[key].map((x,i)=>x-forme[0][key][i]);
      t.setAttribute(at,access('VEC3',compatti(delta,3,id)));
    }
    prim.addTarget(t);
  }
  const m=documento.createMesh(nome).addPrimitive(prim).setWeights([0,0,0]).setExtras({targetNames:nomi});
  scena.addChild(documento.createNode(nome).setMesh(m));
  console.log(nome,indice.length/3,'triangoli');
}
await costruisci('atleta_vicino',esterni,pose,2800,true);
await costruisci('atleta_lontano',esterni,pose,560,false);
await costruisci('testa_vicina',testa,teste,790,true);
await costruisci('testa_lontana',testa,teste,148,false);
await io.write(file('public/modelli/panchina-atleta.glb'),documento);
