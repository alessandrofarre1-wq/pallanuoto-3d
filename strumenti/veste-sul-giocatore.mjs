// Il capo e le mani restano quelli del giocatore. Questo modulo trasferisce
// esclusivamente tessuto, cintura e risvolti dall'abito in posa A alle stesse
// giunture usate nel calcolo delle quattro pose del giocatore.
import { Matrix4, Triangle, Vector3 } from 'three';
const v=(x,y,z)=>new Vector3(x,y,z);
const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
function telaio(a,b,fronte){
  const y=b.clone().sub(a), altezza=y.length(); y.divideScalar(altezza);
  const x=y.clone().cross(fronte).normalize(),z=x.clone().cross(y);
  return new Matrix4().makeBasis(x,y.multiplyScalar(altezza),z).setPosition(a);
}
const segmenti=[
  ['tronco','pelvis','neck_01',v(0,.944,-.026),v(0,1.493,-.059),1.10,1.12]
];
for(const [lato,s] of [['l',1],['r',-1]]){
  // Il cerchio del polsino misurato sulla stoffa termina a x=±0,477 m.
  const spalla=v(s*.190,1.448,-.061),gomito=v(s*.331,1.209,-.024),polso=v(s*.477,.954,.041);
  const anca=v(s*.097,.936,-.028),ginocchio=v(s*.169,.490,-.05),caviglia=v(s*.189,.099,-.064);
  segmenti.push(['braccio_'+lato,'upperarm_'+lato,'lowerarm_'+lato,spalla,gomito,1.13,1.13],
    ['avambraccio_'+lato,'lowerarm_'+lato,'hand_'+lato,gomito,polso,1.10,1.10],
    ['coscia_'+lato,'thigh_'+lato,'calf_'+lato,anca,ginocchio,1.08,1.10],
    ['gamba_'+lato,'calf_'+lato,'foot_'+lato,ginocchio,caviglia,1.08,1.10]);
}
const fr=v(0,0,1);
function scheletroAbito(giunture){
  const matrici={};
  for(const [nome,radice,figlio,inizio,fine,largo,spesso] of segmenti){
    const a=giunture[radice], b=giunture[figlio];
    const estremita=b.luogo.clone();
    if(nome.startsWith('avambraccio'))estremita.lerp(a.luogo,.035);
    const dal=telaio(inizio,fine,fr),nuovo=telaio(a.luogo,estremita,fr.clone().applyQuaternion(a.rotazione));
    matrici[nome]=nuovo.multiply(new Matrix4().makeScale(largo,1,spesso)).multiply(dal.invert());
  }
  return matrici;
}
function pesiAbito(q){
  const x=Math.abs(q.x), h=q.y, l=q.x>0?'l':'r';
  const baseAx=.205-.085*smooth(1.20,1.445,h);
  const ampiezza=.05+.10*smooth(1.22,1.43,h);
  const manica=smooth(baseAx,baseAx+ampiezza,x)*smooth(.855,.912,h);
  // Sotto l'ascella le due superfici non sono connesse: una manica lontana
  // dal busto appartiene interamente al braccio anche all'orlo del polsino.
  const wBraccio=x>.31&&h>.84?1:manica;
  const avambraccio=1-smooth(1.15,1.26,h);
  const gonna=(1-smooth(.83,1.01,h))*(1-wBraccio),gamba=1-smooth(.43,.58,h);
  const sx=smooth(-.10,.10,q.x);
  return [
    ['tronco',1-wBraccio-gonna],['braccio_'+l,wBraccio*(1-avambraccio)],['avambraccio_'+l,wBraccio*avambraccio],
    ['coscia_l',gonna*sx*(1-gamba)],['coscia_r',gonna*(1-sx)*(1-gamba)],
    ['gamba_l',gonna*sx*gamba],['gamba_r',gonna*(1-sx)*gamba]
  ].filter(([,peso])=>peso>1e-6);
}
function normali(pos,indici){
  const perPunto=new Map(), chiave=p=>p.toArray().map(x=>Math.round(x*1e5)).join(',');
  const punti=Array.from({length:pos.length/3},(_,i)=>v().fromArray(pos,3*i)), chiavi=punti.map(chiave);
  for(let i=0;i<indici.length;i+=3){
    const [a,b,c]=indici.subarray(i,i+3);
    const n=punti[b].clone().sub(punti[a]).cross(punti[c].clone().sub(punti[a]));
    for(const j of [a,b,c]){
      const key=chiavi[j]; if(!perPunto.has(key))perPunto.set(key,v());perPunto.get(key).add(n);
    }
  }
  const n=new Float32Array(pos.length);
  for(let i=0;i<punti.length;i++)perPunto.get(chiavi[i]).normalize().toArray(n,3*i);
  return n;
}
// Il tessuto deve rispettare anche il volume dei deltoidi e delle cosce
// quando il rig piega le giunture. Si adatta al corpo già posato; la
// correzione agisce sul capo di stoffa, mai sulla geometria dell'atleta.
function superficieCorpo(posa,corpo){
  const cella=.08, celle=new Map();
  for(let i=0;i<corpo.indici.length;i+=3){
    const id=corpo.indici.slice(i,i+3);
    const bind=id.map(j=>v().fromArray(corpo.pos,3*j));
    const centro=bind[0].clone().add(bind[1]).add(bind[2]).divideScalar(3);
    if(centro.y>1.495||Math.abs(centro.x)>.726)continue;
    const pos=id.map(j=>v().fromArray(posa.P,3*j)),tri=new Triangle(...pos);
    if(tri.getArea()<1e-8)continue;
    const normale=id.map(j=>v().fromArray(posa.N,3*j));
    const elemento={centro,tri,normale};
    const min=pos[0].clone().min(pos[1]).min(pos[2]).addScalar(-.09).divideScalar(cella).floor();
    const max=pos[0].clone().max(pos[1]).max(pos[2]).addScalar(.09).divideScalar(cella).floor();
    for(let x=min.x;x<=max.x;x++)for(let y=min.y;y<=max.y;y++)for(let z=min.z;z<=max.z;z++){
      const key=[x,y,z].join(','); if(!celle.has(key))celle.set(key,[]);celle.get(key).push(elemento);
    }
  }
  return (q,origine)=>{
    const vicini=celle.get(q.clone().divideScalar(cella).floor().toArray().join(','));
    if(!vicini)return v();
    const x=Math.abs(origine.x);
    const manica=x>.235&&origine.y>.86, ascella=origine.y>1.26;
    let dist=.085**2, scelta;
    const tmp=v(), contatto=v();
    for(const f of vicini){
      const bx=Math.abs(f.centro.x);
      if(manica){
        if(f.centro.x*origine.x<0||bx<(ascella?.09:.20)||f.centro.y<1.11)continue;
      }else if(bx>.29||Math.abs(f.centro.y-origine.y)>.35)continue;
      f.tri.closestPointToPoint(q,tmp);
      const d=q.distanceToSquared(tmp);
      if(d<dist){dist=d;scelta=f;contatto.copy(tmp);}
    }
    if(!scelta)return v();
    const bar=scelta.tri.getBarycoord(contatto,tmp), ns=scelta.normale;
    const n=ns[0].clone().multiplyScalar(bar.x).addScaledVector(ns[1],bar.y).addScaledVector(ns[2],bar.z).normalize();
    const lato=q.clone().sub(contatto).dot(n);
    return n.multiplyScalar(Math.max(0,Math.min(.042,.014-lato)));
  };
}
function fuoriDallaPelle(pos,indice,riposo,spinta){
  // UV indipendenti su ogni faccia: un vertice condiviso riceve la stessa
  // correzione su entrambi i lati della cucitura. Si provano anche i centri e
  // i lati dei triangoli, affinché una faccia larga non tagli la spalla.
  const unici=[],origini=[],mappa=new Map(),id=[];
  for(let i=0;i<pos.length/3;i++){
    const q=v().fromArray(riposo,3*i), chiave=q.toArray().join('/');
    if(!mappa.has(chiave)){
      mappa.set(chiave,unici.length); unici.push(v().fromArray(pos,3*i));origini.push(q);
    }
    id.push(mappa.get(chiave));
  }
  const elementi=Array.from(indice,k=>id[k]);
  for(let giro=0;giro<6;giro++){
    const spinte=unici.map((q,i)=>spinta(q,origini[i]));
    for(let i=0;i<elementi.length;i+=3){
      const t=elementi.slice(i,i+3);
      for(const pesi of [[1/3,1/3,1/3],[.5,.5,0],[.5,0,.5],[0,.5,.5]]){
        const centro=a=>a[t[0]].clone().multiplyScalar(pesi[0]).addScaledVector(a[t[1]],pesi[1]).addScaledVector(a[t[2]],pesi[2]);
        const d=spinta(centro(unici),centro(origini)), delta=d.lengthSq();
        for(let j=0;j<3;j++)if(pesi[j]&&delta>spinte[t[j]].lengthSq())spinte[t[j]]=d;
      }
    }
    if(spinte.every(d=>d.lengthSq()<.000002))break;
    for(let i=0;i<unici.length;i++)unici[i].add(spinte[i]);
  }
  for(let i=0;i<id.length;i++)unici[id[i]].toArray(pos,3*i);
}
export async function aggiungiVesti({stoffa,pose,documento,scena,access,nomi,corpo}){
  const matrici=pose.map(p=>scheletroAbito(p.giunture)),urti=pose.map(p=>superficieCorpo(p,corpo));
  for(const dettaglio of ['vicina','lontana']){
    const nome='veste_'+dettaglio;
    const origine=stoffa.getRoot().listMeshes().find(m=>m.getName()==='stoffa_'+dettaglio).listPrimitives()[0];
    const xyz=origine.getAttribute('POSITION').getArray(),indice=origine.getIndices().getArray(),N=xyz.length/3;
    const posizioni=matrici.map(()=>new Float32Array(xyz.length)),toppa=new Float32Array(N*2).fill(-2);
    for(let i=0;i<N;i++){
      const q=v().fromArray(xyz,3*i),pesi=pesiAbito(q);
      for(let f=0;f<pose.length;f++){
        const risultato=v();
        for(const [nome,peso] of pesi)risultato.addScaledVector(q.clone().applyMatrix4(matrici[f][nome]),peso);
        const spalla=smooth(1.31,1.45,q.y)*smooth(.08,.15,Math.abs(q.x))*(1-smooth(.26,.32,Math.abs(q.x)));
        risultato.addScaledVector(v(Math.sign(q.x)*.012,.03,0).applyQuaternion(pose[f].giunture.spine_03.rotazione),spalla);
        risultato.toArray(posizioni[f],3*i);
      }
      if(q.z>.058&&q.x>-.02&&q.x<.238&&q.y>1.165&&q.y<1.43)toppa.set([q.x,q.y],2*i);
    }
    for(let f=0;f<pose.length;f++)fuoriDallaPelle(posizioni[f],indice,xyz,urti[f]);
    const ns=posizioni.map(p=>normali(p,indice));
    const t=origine.getMaterial().getBaseColorTexture();
    const tex=documento.createTexture(t.getName()).setImage(t.getImage()).setMimeType(t.getMimeType());
    const mat=documento.createMaterial(nome).setBaseColorTexture(tex).setMetallicFactor(0).setRoughnessFactor(.87).setDoubleSided(true);
    const prim=documento.createPrimitive().setMaterial(mat).setIndices(access('SCALAR',indice));
    prim.setAttribute('POSITION',access('VEC3',posizioni[0])).setAttribute('NORMAL',access('VEC3',ns[0]))
      .setAttribute('TEXCOORD_0',access('VEC2',origine.getAttribute('TEXCOORD_0').getArray()))
      .setAttribute('TEXCOORD_1',access('VEC2',toppa)).setAttribute('_TESSUTO',access('SCALAR',new Float32Array(N).fill(1)));
    for(let f=1;f<pose.length;f++){
      const target=documento.createPrimitiveTarget();
      for(const [semantic,data] of [['POSITION',posizioni],['NORMAL',ns]])
        target.setAttribute(semantic,access('VEC3',data[f].map((x,i)=>x-data[0][i])));
      prim.addTarget(target);
    }
    scena.addChild(documento.createNode(nome).setMesh(documento.createMesh(nome).addPrimitive(prim).setWeights([0,0,0]).setExtras({targetNames:nomi})));
    console.log(nome,indice.length/3,'triangoli');
  }
}
