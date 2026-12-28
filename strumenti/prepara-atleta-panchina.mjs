// Congela le pose dello scheletro del pallanuotista del gioco. Le dieci
// riserve si disegnano per istanze senza dieci scheletri animati in diretta.
import { fileURLToPath } from 'node:url';
import { raccordaGomito } from '../src/grafica/gomito-atleta.js';
import { MANI_ESULTANZA } from '../src/grafica/esultanza-registrata.js';
import { aggiungiVesti } from './veste-sul-giocatore.mjs';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { Matrix4, Object3D, Quaternion, Triangle, Vector3 } from 'three';

const file = nome => fileURLToPath(new URL('../' + nome, import.meta.url));
const io = new NodeIO();
const origine = await io.read(file('src/grafica/modelli/pallanuotista.glb'));
const stoffa = await io.read(file('dati-sorgente/modelli/stoffa-accappatoio.glb'));
const p = origine.getRoot().listMeshes()[0].listPrimitives()[0];
const attr = nome => p.getAttribute(nome).getArray();
const pos = attr('POSITION'), norm = attr('NORMAL'), uv = attr('TEXCOORD_0');
const skin = origine.getRoot().listSkins()[0];
const giunti = attr('JOINTS_0'), pesi = attr('WEIGHTS_0');
const nomi = ['in_piedi', 'battimani', 'esulta', 'prepara_pugno', 'esulta_seduto'];
const vertici = pos.length / 3;
const v = (x, y, z) => new Vector3(x, y, z);
const punto = (a, i) => new Vector3().fromArray(a, 3*i);
const documento = new Document(), buffer = documento.createBuffer(), scena = documento.createScene('Panchina');
const immagine = origine.getRoot().listTextures()[0].getImage();
const jpeg = await sharp(immagine).jpeg({quality:90, chromaSubsampling:'4:4:4'}).toBuffer();
const texture = documento.createTexture('Atlante originale del giocatore').setImage(jpeg).setMimeType('image/jpeg');
const materiale = documento.createMaterial('Giocatore').setBaseColorTexture(texture).setMetallicFactor(0).setRoughnessFactor(.73).setDoubleSided(true);
const access = (tipo, valori) => documento.createAccessor().setBuffer(buffer).setType(tipo).setArray(valori);
// Spazio di riposo comune al corpo e all’abito. Due metri coprono tutto il
// modello: sei byte per punto, con meno di 0,04 mm di errore per coordinata.
const riposo = punti => access('VEC3',Int16Array.from(punti,v=>Math.round(v*16383.5))).setNormalized(true);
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

// Solo per le riserve. Il modello in acqua conserva la presa del pallone.
// La misura parte dalla piega del polso, che resta dov’è anche nel pugno.
const maniPanchina=['l','r'].map(lato=>{
  const mano=leggi('hand_'+lato), prefisso=lato==='r'?'rightHand':'leftHand';
  const lungo=bind.get(prefisso+'Middle1').p.clone().normalize();
  const largo=bind.get(prefisso+'Index1').p.clone().sub(bind.get(prefisso+'Pinky1').p);
  largo.addScaledVector(lungo,-largo.dot(lungo)).normalize();
  const spessore=lungo.clone().cross(largo).normalize();
  const polso=mano.getWorldPosition(v()), asse=lungo.clone().applyQuaternion(mondo(mano)), punti=[];
  for(let i=0;i<vertici;i++){
    const d=punto(pos,i).sub(polso).dot(asse);
    if(d<=.005)continue;
    const u=Math.min(1,(d-.005)/.039);
    punti.push([i,u*u*(3-2*u)]);
  }
  return {mano,lungo,largo,spessore,punti};
});
function proporzionaMani(P,N){
  const q=v(),n=v();
  for(const {mano,lungo,largo,spessore,punti} of maniPanchina){
    const polso=mano.getWorldPosition(v()), rot=mondo(mano);
    const assi=[lungo,largo,spessore].map(asse=>asse.clone().applyQuaternion(rot));
    for(const [i,peso] of punti){
      q.fromArray(P,3*i).sub(polso);n.fromArray(N,3*i);
      const scala=[1+.145*peso,1+.215*peso,1+.13*peso];
      // Stessa trasformazione del palmo e delle cinque dita già articolate.
      const finale=polso.clone(), normale=v();
      for(let j=0;j<3;j++){
        finale.addScaledVector(assi[j],q.dot(assi[j])*scala[j]);
        normale.addScaledVector(assi[j],n.dot(assi[j])/scala[j]);
      }
      finale.toArray(P,i*3);normale.normalize().toArray(N,i*3);
    }
  }
}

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
function orientamentoMano(lato, asse, palmo) {
  const x=asse.clone().normalize().multiplyScalar(lato==='l'?1:-1);
  const y=palmo.clone().cross(x).normalize(), z=x.clone().cross(y).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));
}
function segmento(nome,figlio,verso,orientamento){
  const dal=bind.get(figlio).p.clone().normalize().applyQuaternion(orientamento);
  const correzione=new Quaternion().setFromUnitVectors(dal,verso.clone().normalize());
  ruotaMondo(leggi(nome),correzione.multiply(orientamento));
}

const riposoOsso=Object.fromEntries(['l','r'].flatMap(lato=>['upperarm','lowerarm'].map(nome=>{
  const id=nome+'_'+lato;
  return [id,mondo(leggi(id))];
})));
// Trasportiamo il telaio del braccio sul gomito prima della pronazione. I
// palmi conservano posizione e direzione, mentre la torsione si distribuisce
// lungo spalla, avambraccio e polso invece di schiacciare la sola piega.
function accompagnaAvambraccio(lato,braccio,avambraccio,palmo,appoggi){
  const upper='upperarm_'+lato, lower='lowerarm_'+lato, hand='hand_'+lato;
  const asseBraccio=braccio.clone().normalize(),asseAvambraccio=avambraccio.clone().normalize();
  direzione(upper,lower,asseBraccio.clone());
  const baseBraccio=mondo(leggi(upper));
  const riferimento=baseBraccio.clone().multiply(riposoOsso[upper].clone().invert()).multiply(riposoOsso[lower]);
  const asseBind=bind.get(hand).p.clone().normalize().applyQuaternion(riferimento);
  riferimento.premultiply(new Quaternion().setFromUnitVectors(asseBind,asseAvambraccio));
  // In chiusura del battimani le superfici dei palmi sono già a contatto:
  // partiamo dalla rotazione dell'avambraccio che portava alla presa.
  if(appoggi){
    direzione(lower,hand,asseAvambraccio.clone());
    const osso=leggi(lower),i=ossa.indexOf(osso);
    appoggi.set(i,osso.matrixWorld.clone().multiply(new Matrix4().fromArray(inversi,16*i)));
  }
  segmento(lower,hand,asseAvambraccio,palmo);
  const twist=mondo(leggi(lower)).multiply(riferimento.clone().invert());
  let angolo=2*Math.atan2(v(twist.x,twist.y,twist.z).dot(asseAvambraccio),twist.w);
  if(angolo>Math.PI)angolo-=2*Math.PI;
  if(angolo<-Math.PI)angolo+=2*Math.PI;
  ruotaMondo(leggi(upper),baseBraccio.premultiply(new Quaternion().setFromAxisAngle(asseBraccio,.36*angolo)));
  riferimento.premultiply(new Quaternion().setFromAxisAngle(asseAvambraccio,.69*angolo));
  ruotaMondo(leggi(lower),riferimento);
  ruotaMondo(leggi(hand),palmo);
}

// Profilo per il pugno mantenuto fermo. Le distanze sulla mesh, incluse le
// estremità, guidano la chiusura: le nocche dell'indice e del medio fanno
// da appoggio al pollice senza che i polpastrelli entrino nel palmo.
// Le coordinate del pollice seguono lo stesso sistema dell'atleta in acqua.
const pugnoPanchina={
  Thumb:[.4542,.6324,.3297,.2765,-.3569,-.90,58.97,45.17],
  Index:[77.6,75.4,29.3,7],Middle:[78.7,89.9,41.5,-5],
  Ring:[70.5,86.9,38.8,-9],Pinky:[66.5,79.3,37.6,-9],
};
function ditaEsultanza(lato, forma) {
  const rad=Math.PI/180, verso=lato==='r'?1:-1, prefisso=verso===1?'rightHand':'leftHand';
  const base=n=>bind.get(prefisso+n+'1').p;
  const avanti=base('Middle').clone().normalize();
  const palmo=base('Index').clone().sub(base('Pinky')).cross(avanti).multiplyScalar(verso).normalize();
  const laterale=avanti.clone().cross(palmo).multiplyScalar(verso);
  const vettore=(x,y,z)=>avanti.clone().multiplyScalar(x).addScaledVector(palmo,y).addScaledVector(laterale,z);
  for(const [dito,profilo] of Object.entries(forma==='pugno'?pugnoPanchina:MANI_ESULTANZA.forme.rilassata)){
    const ossa=[1,2,3].map(n=>leggi(prefisso+dito+n));
    if(dito==='Thumb'){
      const asse=vettore(...profilo.slice(0,3)).normalize(),tampone=vettore(...profilo.slice(3,6));
      tampone.addScaledVector(asse,-asse.dot(tampone)).normalize();
      ossa[0].quaternion.setFromRotationMatrix(new Matrix4().makeBasis(asse.clone().cross(tampone),asse,tampone));
      for(let j=1;j<3;j++)ossa[j].quaternion.setFromAxisAngle(v(1,0,0),profilo[5+j]*rad);
    }else{
      ossa[0].rotateZ(verso*profilo[3]*rad);
      for(let j=0;j<3;j++)ossa[j].rotateX(profilo[j]*rad);
    }
  }
}

// Le ginocchia arrivano davanti alla seduta, i palmi si guardano
// nell'applauso. Nel pugno le falangi si chiudono sulle proprie ossa.
function posa(fase) {
  for (const [nome,o] of oggetti) {
    o.position.copy(bind.get(nome).p); o.quaternion.copy(bind.get(nome).q);
  }
  root.updateMatrixWorld(true);
  const esultaSeduto=fase==='esulta_seduto', seduto=fase==='seduto'||esultaSeduto, applauso=fase==='battimani', prepara=fase==='prepara_pugno',
    pugno=fase==='esulta'||prepara;
  const appoggi=applauso?new Map():null;
  const anca=leggi('pelvis');
  anca.position.z+=seduto?0:.36;
  anca.position.y-=seduto?.364:0;
  leggi('spine_01').rotateX(esultaSeduto?.18:seduto?.12:.045);
  leggi('neck_01').rotateX(esultaSeduto?-.16:seduto?-.07:-.03);
  if(esultaSeduto)leggi('neck_01').rotateY(-.07);
  root.updateMatrixWorld(true);
  for(const [lato,s] of [['l',1],['r',-1]]){
    const sn=nome=>nome+'_'+lato;
    const alzato=pugno&&s===-1;
    direzione(sn('thigh'),sn('calf'),seduto?v(s*.16,-.13,1):v(s*.09,-1,.08));
    direzione(sn('calf'),sn('foot'),seduto?v(s*.025,-1,-.12):v(s*.04,-1,-.05));
    ruotaMondo(leggi(sn('foot')),new Quaternion());
    let braccio, avambraccio, dita, normale;
    if(seduto){
      braccio=v(s*.25,-.94,.60); avambraccio=v(-s*.35,esultaSeduto?-.23:-.43,1);
      dita=v(-s*.24,-.36,1); normale=v(0,-1,-.32);
    }else if(alzato){
      // Gomito libero davanti alle costole in preparazione. Il colpo sale
      // con il gomito ancora flesso e le nocche in asse con l'avambraccio.
      braccio=prepara?v(-.29,-.95,.36):v(-.55,.13,.60);
      avambraccio=prepara?v(.45,.71,.39):v(.47,.96,-.24);
      dita=avambraccio.clone();
      normale=v(.92,0,-.34);
      // Davanti al petto il palmo è più basso e rivolto all'interno. La
      // pronazione accompagna la salita; le dita chiuse non si attraversano.
      if(prepara)normale.applyAxisAngle(avambraccio.clone().normalize(),-40*Math.PI/180);
    }else if(pugno){
      braccio=v(s*.33,-1,.12); avambraccio=v(-s*.06,-.93,.36);
      dita=avambraccio.clone(); normale=v(-s,.0,.08);
    }else{
      braccio=v(s*(applauso?.04:.82),-.48,1);
      // Gli avambracci accompagnano entrambe le mani fino al contatto.
      // Al culmine i medi restano quasi paralleli.
      avambraccio=v(-s*(applauso?2.14:.65),.9,.55);
      dita=v(applauso?0:-s*.1,.98,.17); normale=v(-s,0,0);
    }
    const orientamento=orientamentoMano(lato,dita,normale);
    if(pugno){
      // L'incavo del gomito guarda la flessione. La pronazione è
      // distribuita sull'avambraccio invece di torcere la pelle al polso.
      if(prepara&&alzato)accompagnaAvambraccio(lato,braccio,avambraccio,orientamento);
      else{
        segmento(sn('upperarm'),sn('lowerarm'),braccio,orientamentoMano(lato,braccio,avambraccio));
        segmento(sn('lowerarm'),sn('hand'),avambraccio,orientamento);
        ruotaMondo(leggi(sn('hand')),orientamento);
      }
      ditaEsultanza(lato,alzato?'pugno':'rilassata');
      continue;
    }
    accompagnaAvambraccio(lato,braccio,avambraccio,orientamento,appoggi);
    const prefisso=s===1?'leftHand':'rightHand';
    for(const dito of ['Thumb','Index','Middle','Ring','Pinky']){
      for(let j=1;j<=3;j++) {
        const q=leggi(prefisso+dito+j);
        const angolo=applauso?.008:dito==='Thumb'?.035:seduto?.13:.06;
        q.rotateX(angolo);
        // Nel battimani il pollice si apre sul piano della mano e lascia i
        // palmi liberi di incontrarsi prima delle punte.
        if(applauso&&dito==='Thumb'&&j===1)
          q.quaternion.premultiply(new Quaternion().setFromAxisAngle(v(1,0,0),-1.10));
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
      const osso=giunti[4*i+k],m=trasformazioni[osso];
      const pt=a.clone().applyMatrix4(m),n=b.clone().transformDirection(m);
      const appoggio=appoggi?.get(osso);
      if(appoggio&&Math.abs(a.x)>.705&&a.z>-.052){
        // Solo alla chiusura: le due superfici del palmo si toccano a
        // x=0,724–0,751. Il raccordo termina sul cuscinetto, oltre il polso.
        const u=Math.min(1,(Math.abs(a.x)-.705)/.019),v=Math.min(1,(a.z+.052)/.024);
        const peso=u*u*(3-2*u)*v*v*(3-2*v);
        pt.lerp(a.clone().applyMatrix4(appoggio),peso);
        n.lerp(b.clone().transformDirection(appoggio),peso);
      }
      puntoPosa.addScaledVector(pt,w);normalePosa.addScaledVector(n,w);
    }
    raccordaGomito(a,b,trasformazioni,giunti,pesi,i,puntoPosa,normalePosa);
    puntoPosa.toArray(P,i*3); normalePosa.normalize().toArray(N,i*3);
  }
  proporzionaMani(P,N);
  // Piedi a terra in ogni posa; la stessa traslazione vale per tutto il corpo.
  let fondo=Infinity; for(let i=1;i<P.length;i+=3) fondo=Math.min(fondo,P[i]);
  for(let i=1;i<P.length;i+=3) P[i]-=fondo;
  const giunture={};
  for(const [nome,o] of oggetti){
    const luogo=o.getWorldPosition(v());luogo.y-=fondo;
    giunture[nome]={luogo,rotazione:mondo(o)};
  }
  // Basi locali per riportare lo scarto del viso e del busto nelle sei pose.
  const basiForma=['head','spine_03'].map(nome=>{
    const e=trasformazioni[ossa.indexOf(leggi(nome))].elements;
    return [e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10]];
  });
  return {P,N,giunture,seduto,basiForma};
}
// Il sorriso di chi applaude resta riconoscibile anche tra due battimani.
// Nel grido le commissure rimangono sollevate mentre si apre la mandibola.
// Le sei pose attingono alle espressioni originali del modello in acqua.
const sorrisoApplauso={sorriso_s:.98,sorriso_d:.93,guance_su:.72,occhi_stretti:.22,
  labbro_su:.21,bocca_larga:.25,sopracciglia_su:.40,sopracciglia_su_interno:.25};
const espressioni=[
  {occhi_stretti:.055,sopracciglia_su_interno:.035},
  {...sorrisoApplauso,bocca_aperta:.16},
  {...sorrisoApplauso,bocca_aperta:.13,guance_su:.75},
  {sorriso_s:1,sorriso_d:.97,guance_su:.85,occhi_stretti:.24,
    sopracciglia_su:.49,sopracciglia_su_interno:.32,bocca_aperta:.32,bocca_larga:.32,labbro_su:.22},
  {sorriso_s:.81,sorriso_d:.94,guance_su:.64,occhi_stretti:.20,
    sopracciglia_su:.26,sopracciglia_su_interno:.17,bocca_aperta:.085,bocca_larga:.23,labbro_su:.09},
  {sorriso_s:.92,sorriso_d:.78,guance_su:.73,occhi_stretti:.26,
    sopracciglia_su:.31,sopracciglia_su_interno:.21,bocca_aperta:.025,bocca_larga:.17,labbro_su:.03},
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

const indici=p.getIndices().getArray(), bocca=attr('_BOCCA'), zona=attr('_ZONA');
const esterni=[];
for(let i=0;i<indici.length;i+=3){
  const t=Array.from(indici.slice(i,i+3));
  if(t.every(k=>bocca[k]>.5))continue;
  esterni.push(...t);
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
  // Un solo corpo in primo piano: stessi 8.365 triangoli e 8.021 vertici,
  // numerati esattamente come nel GLB dell'atleta in acqua. La veste si
  // disegna sopra. Soltanto da lontano cambia il livello di dettaglio.
  const indice=vicino?new Uint32Array(indici):MeshoptSimplifier.simplifyWithAttributes(
    new Uint32Array(selezione),pos,3,vincoli,5,[.35,.35,.035,.035,.035],null,3*limite,1,['Permissive'])[0];
  const id=vicino?Array.from({length:vertici},(_,i)=>i):Array.from(indice);
  const texLontana=vicino?null:await atlanteLontano(nome,indice);
  const order=Uint16Array.from(indice,(k,i)=>vicino?k:i);
  const prim=documento.createPrimitive().setMaterial(texLontana?.mat??materiale).setIndices(access('SCALAR',order));
  for(const [at,n,a] of [['POSITION',3,forme[0].P],['NORMAL',3,forme[0].N],['TEXCOORD_0',2,uv],
    ['TEXCOORD_1',2,bandiera],['_RIPOSOY',1,quota],['_BOCCA',1,bocca],['_ZONA',3,zona],['_NUMERO',1,sette],['_UVNUM',2,numero],['_VOLTO',2,volto]])
    prim.setAttribute(at,access(n===1?'SCALAR':'VEC'+n,at==='TEXCOORD_0'&&texLontana?texLontana.coord:compatti(a,n,id)));
  prim.setAttribute('_RIPOSO',riposo(compatti(pos,3,id)));
  for(const [i,f] of forme.slice(1).entries()) {
    const t=documento.createPrimitiveTarget(nomi[i]);
    for(const [at,key] of [['POSITION','P'],['NORMAL','N']]){
      const delta=f[key].map((x,i)=>x-forme[0][key][i]);
      t.setAttribute(at,access('VEC3',compatti(delta,3,id)));
    }
    prim.addTarget(t);
  }
  const m=documento.createMesh(nome).addPrimitive(prim).setWeights(nomi.map(()=>0)).setExtras({targetNames:nomi,basiForma:forme.map(f=>f.basiForma)});
  scena.addChild(documento.createNode(nome).setMesh(m));
  console.log(nome,indice.length/3,'triangoli');
}
await costruisci('atleta_vicino',esterni,pose,indici.length/3,true);
await costruisci('atleta_lontano',esterni,pose,560,false);
await aggiungiVesti({stoffa,pose,documento,scena,access,riposo,nomi,corpo:{indici:esterni,pos}});
await io.write(file('public/modelli/panchina-atleta.glb'),documento);
