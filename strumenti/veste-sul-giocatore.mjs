// Il capo e le mani restano quelli del giocatore. Questo modulo trasferisce
// esclusivamente tessuto, cintura e risvolti dall'abito in posa A alle stesse
// giunture usate nel calcolo delle pose del giocatore.
import { Matrix4, Triangle, Vector3 } from 'three';
import sharp from 'sharp';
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
  segmenti.push(['braccio_'+lato,'upperarm_'+lato,'lowerarm_'+lato,spalla,gomito,1.01,1.02],
    ['avambraccio_'+lato,'lowerarm_'+lato,'hand_'+lato,gomito,polso,.92,.94],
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
// Nel modello in posa A l'interno del gomito rasenta la schiena. Un punto
// vicino nello spazio può appartenere all'altro pannello. Sotto l'ascella
// separiamo i tre lembi sulla topologia della stoffa, quindi sfumiamo la
// cucitura lungo i vicini di superficie fino alla spalla.
function appartenenzaManiche(xyz,indice){
  const elenco=[],mappa=new Map(),id=[];
  for(let i=0;i<xyz.length/3;i++){
    const q=v().fromArray(xyz,3*i), chiave=q.toArray().map(x=>Math.round(x*1e5)).join(',');
    if(!mappa.has(chiave)){mappa.set(chiave,elenco.length);elenco.push({q,vicini:new Set(),peso:0,fisso:false});}
    id.push(mappa.get(chiave));
  }
  for(let i=0;i<indice.length;i+=3)for(let k=0;k<3;k++){
    const a=id[indice[i+k]], b=id[indice[i+(k+1)%3]];
    elenco[a].vicini.add(b);elenco[b].vicini.add(a);
  }
  const limite=1.145;
  for(let j=0;j<elenco.length;j++){
    if(elenco[j].fisso||elenco[j].q.y>limite)continue;
    const queue=[j];elenco[j].fisso=true;
    for(let i=0;i<queue.length;i++)for(const k of elenco[queue[i]].vicini){
      if(elenco[k].fisso||elenco[k].q.y>limite)continue;
      elenco[k].fisso=true;queue.push(k);
    }
    const manica=queue.some(k=>Math.abs(elenco[k].q.x)>.38);
    for(const k of queue)elenco[k].peso=Number(manica);
  }
  for(const o of elenco)if(!o.fisso){
    const q=o.q,x=Math.abs(q.x),h=q.y;
    const s=Math.max(0,Math.min(1,(h-1.209)/.239));
    const distanza=Math.hypot(x-(.331-.141*s),q.z-(-.024-.037*s));
    const valore=smooth(.12,.28,x)*(1-smooth(.09,.17,distanza));
    if(x<.118 || (h<1.37 && (distanza>.148 || (q.z<-.115&&x<.234)))){
      o.peso=0;o.fisso=true;
    }else if(h<1.36&&distanza<.096&&x>.24){o.peso=1;o.fisso=true;}
    else o.peso=valore;
  }
  for(let it=0;it<65;it++){
    const valori=elenco.map(o=>{
      if(o.fisso)return o.peso;
      let s=0,p=0;
      for(const k of o.vicini){const w=1/Math.max(.00005,o.q.distanceToSquared(elenco[k].q)); s+=w*elenco[k].peso;p+=w;}
      return p?s/p:o.peso;
    });
    elenco.forEach((o,j)=>o.peso=valori[j]);
  }
  return id.map(k=>elenco[k].peso);
}
function pesiAbito(q,wBraccio){
  const h=q.y, l=q.x>0?'l':'r';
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
    const min=pos[0].clone().min(pos[1]).min(pos[2]).addScalar(-.15).divideScalar(cella).floor();
    const max=pos[0].clone().max(pos[1]).max(pos[2]).addScalar(.15).divideScalar(cella).floor();
    for(let x=min.x;x<=max.x;x++)for(let y=min.y;y<=max.y;y++)for(let z=min.z;z<=max.z;z++){
      const key=[x,y,z].join(','); if(!celle.has(key))celle.set(key,[]);celle.get(key).push(elemento);
    }
  }
  return (q,origine,aderenza=false)=>{
    const vicini=celle.get(q.clone().divideScalar(cella).floor().toArray().join(','));
    if(!vicini)return v();
    const x=Math.abs(origine.x);
    const manica=x>.235&&origine.y>.86, ascella=origine.y>1.26;
    let dist=(aderenza?.17:.085)**2, scelta;
    const tmp=v(), contatto=v();
    for(const f of vicini){
      const bx=Math.abs(f.centro.x);
      if(aderenza){
        if(f.centro.x*origine.x<0||f.centro.y<1.255)continue;
        if(aderenza==='manica'){
          const avambraccio=1-smooth(1.13,1.29,origine.y);
          if(bx<.112+avambraccio*.25||bx>.51+avambraccio*.20)continue;
        }else if(f.centro.x>-.095||f.centro.x<-.44)continue;
      }else if(manica){
        if(f.centro.x*origine.x<0||bx<(ascella?.09:.20)||f.centro.y<1.11)continue;
      }else if(bx>.29||Math.abs(f.centro.y-origine.y)>.35)continue;
      f.tri.closestPointToPoint(q,tmp);
      const d=q.distanceToSquared(tmp);
      if(d<dist){dist=d;scelta=f;contatto.copy(tmp);}
    }
    if(!scelta)return v();
    if(aderenza){
      // La spalla dell'abito cade sulla testa dell'omero. A pugno alto
      // il peso resta sul deltoide, evitando stoffa tesa a punta lateralmente.
      const d=Math.sqrt(dist),agio=aderenza==='manica'?.027:.034+.012*smooth(-.30,-.10,origine.x);
      return d>agio?contatto.clone().sub(q).multiplyScalar(Math.min(d-agio,.062)/d):v();
    }
    const bar=scelta.tri.getBarycoord(contatto,tmp), ns=scelta.normale;
    const n=ns[0].clone().multiplyScalar(bar.x).addScaledVector(ns[1],bar.y).addScaledVector(ns[2],bar.z).normalize();
    const lato=q.clone().sub(contatto).dot(n);
    return n.multiplyScalar(Math.max(0,Math.min(.042,.014-lato)));
  };
}
// L'olecrano porta indietro la stoffa quando l'avambraccio sale davanti
// al viso. Il tassello posteriore resta ampio tra polsino e bicipite.
function agioDietroGomito(q){
  const articolazione=1-smooth(.036,.090,Math.abs(q.y-1.21));
  const retro=(1-smooth(-.065,.070,q.z))*smooth(.97,1.05,q.y)*(1-smooth(1.27,1.36,q.y));
  return Math.max(articolazione,retro);
}
function fuoriDallaPelle(pos,indice,riposo,spinta,pugno,maniche){
  // UV indipendenti su ogni faccia: un vertice condiviso riceve la stessa
  // correzione su entrambi i lati della cucitura. Si provano anche i centri e
  // i lati dei triangoli, affinché una faccia larga non tagli la spalla.
  const unici=[],origini=[],mappa=new Map(),id=[];
  for(let i=0;i<pos.length/3;i++){
    const q=v().fromArray(riposo,3*i), chiave=q.toArray().join('/');
    if(!mappa.has(chiave)){
      mappa.set(chiave,unici.length); const p=v().fromArray(pos,3*i);
      const gomito=agioDietroGomito(q);
      const agio=(1-gomito)*smooth(.12,.86,maniche[i])*smooth(.90,1.06,q.y)*(1-smooth(1.44,1.53,q.y));
      if(agio>0)p.addScaledVector(spinta(p,q,'manica'),agio*.93);
      unici.push(p);origini.push(q);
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
  if(pugno){
    for(let i=0;i<unici.length;i++){
      const q=origini[i];
      if(q.x<-.095&&q.x>-.32&&q.y>1.27){
        const spalla=smooth(1.27,1.39,q.y)*smooth(.095,.16,-q.x)*(1-smooth(.27,.32,-q.x));
        unici[i].addScaledVector(spinta(unici[i],q,true),spalla);
      }
    }
  }
  for(let i=0;i<id.length;i++)unici[id[i]].toArray(pos,3*i);
}
// L'allaccio tiene la stoffa contro il fianco. La falda sovrapposta scende
// in diagonale dal nodo; dal ginocchio torna verso l'altro lembo. Il rilievo
// è nella geometria e resta leggibile anche nei colori scuri delle nazionali.
function piegaDavanti(q){
  const u=1-smooth(.42,.99,q.y),cucitura=.018-.105*u+.018*Math.sin(Math.PI*u);
  const x=q.x-cucitura,fronte=smooth(.024,.12,q.z);
  const labbro=Math.exp(-((x/.030)**2)),rientro=Math.exp(-(((x+.037)/.032)**2));
  return {fronte,labbro,rilievo:fronte*(.014*labbro-.012*rientro),rialzo:fronte*(.035*labbro+.012*smooth(-.04,.0,x))};
}
function sagomaTronco(p,q,manica,g){
  const fianco=smooth(.04,.185,Math.abs(q.x)),legatura=smooth(.83,.97,q.y)*(1-smooth(1.02,1.22,q.y));
  const taglio=(1-manica)**2*smooth(.85,.96,q.y)*(1-smooth(1.35,1.48,q.y));
  p.x*=1-taglio*fianco*(.13+.055*legatura);
  p.z+=(g.spine_02.luogo.z-p.z)*taglio*(.19+.07*legatura);
}
// Nelle pose erette il tessuto scende a piombo intorno alle cosce e si
// richiude all'orlo. In quella seduta il davanti si stende sulle cosce,
// scende tra loro e oltre la rotula. La parte dietro resta sotto la seduta.
function sagomaFalde(p,q,g,seduto){
  const forza=1-smooth(.83,.98,q.y);
  if(!forza)return;
  const u=Math.max(0,Math.min(1,(.935-q.y)/.522));
  const anca=g[q.x>=0?'thigh_l':'thigh_r'].luogo,ginocchio=g[q.x>=0?'calf_l':'calf_r'].luogo;
  const piega=piegaDavanti(q),orlo=1-smooth(.42,.55,q.y);
  if(!seduto){
    const asseZ=anca.z+(ginocchio.z-anca.z)*u;
    const rientro=.13+.24*u;
    p.x*=1-forza*(.035+.12*u)*smooth(.03,.18,Math.abs(q.x));
    p.z+=(asseZ-p.z)*rientro*forza;
    const onde=.010*Math.cos((q.x-.03)*38)*smooth(.025,.11,q.z)*smooth(.44,.55,q.y);
    p.z+=forza*(piega.rilievo+onde);
    p.y+=orlo*piega.rialzo*forza;
    return;
  }
  // Quando il ginocchio è piegato l'orlo continua a pendere: stringere
  // tutta la circonferenza verso la rotula orienterebbe il foro in avanti.
  const davanti=smooth(-.04,.105,q.z),lato=Math.abs(q.x);
  const asseX=Math.abs(anca.x+(ginocchio.x-anca.x)*u);
  const centro=1-smooth(.026,asseX*.91,lato),interno=smooth(-.06,.105,q.z);
  const coscia=smooth(.03,.20,u)*(1-smooth(.74,.97,u));
  const oltre=ginocchio.z+.105,fuoriGinocchio=Math.max(0,p.z-oltre);
  // Avvicina il pannello al dorso delle cosce sfruttando la rotazione
  // dell'anca e la sede reale delle ginocchia. L'orlo va davanti agli stinchi.
  p.y-=forza*interno*coscia*(.043+.072*centro);
  p.y+=piega.rialzo*orlo*.55;
  p.z-=forza*(.68*fuoriGinocchio+.018*u*centro*interno);
  p.x*=1-forza*.040*smooth(.115,.23,lato);
  p.y+=forza*coscia*piega.rilievo;
  p.z+=forza*orlo*piega.rilievo*davanti;
}
// Separa soltanto la faccia esterna del davanti. I lembi condividono la
// cucitura alla cintura, più in basso si sormontano con il bordo di quello
// esterno sollevato. La fodera e la trama UV rimangono continue al di sotto.
const bordoFalda=q=>.123-.253*Math.max(0,Math.min(1,(.935-q.y)/.505));
function portafoglio(xyz,indice,uv,toppa,pose,normaliBind,sedute){
  const pos=pose.map(()=>[]),tex=[],stemma=[],origine=[];
  function vertice(j){
    const q=v().fromArray(xyz,j*3);
    return {q,d:q.x-bordoFalda(q),uv:[uv[2*j],uv[2*j+1]],toppa:[toppa[2*j],toppa[2*j+1]],
      pose:pose.map(p=>v().fromArray(p,j*3))};
  }
  function incrocio(a,b){
    const u=a.d/(a.d-b.d), lerp=(p,q)=>p.map((x,k)=>x+(q[k]-x)*u);
    return {q:a.q.clone().lerp(b.q,u),d:0,uv:lerp(a.uv,b.uv),toppa:lerp(a.toppa,b.toppa),
      pose:a.pose.map((p,f)=>p.clone().lerp(b.pose[f],u))};
  }
  function scrivi(p,esterno){
    tex.push(...p.uv);stemma.push(...p.toppa);origine.push(p.q.x,p.q.y,p.q.z);
    const q=p.q,tessuto=smooth(.055,.105,q.z)*(1-smooth(.83,.95,q.y));
    const bordo=tessuto*(1-smooth(.012,.103,Math.abs(p.d)));
    const orlo=(1-smooth(.422,.565,q.y))*bordo;
    for(let f=0;f<pose.length;f++){
      const pt=p.pose[f].clone();
      if(esterno!==null){
        const aggetto=(esterno?.025:-.007)*bordo;
        const seduto=sedute[f]?smooth(.52,.72,q.y):0;
        pt.x+=(esterno?-.038:.011)*bordo;
        pt.y+=(esterno?.072:.006)*orlo+aggetto*seduto;
        pt.z+=aggetto*(1-seduto);
      }
      pos[f].push(...pt.toArray());
    }
  }
  for(let i=0;i<indice.length;i+=3){
    const ids=indice.subarray(i,i+3),tri=Array.from(ids,vertice);
    const q=tri.reduce((a,p)=>a.add(p.q),v()).divideScalar(3);
    const n=Array.from(ids,j=>normaliBind[j*3+2]).reduce((a,b)=>a+b)/3;
    if(q.z<=.043||n<.08||q.y>.98){tri.forEach(p=>scrivi(p,null));continue;}
    const attraversa=tri.some(p=>p.d>0)&&tri.some(p=>p.d<0);
    if(!attraversa){tri.forEach(p=>scrivi(p,tri.some(v=>v.d>0)));continue;}
    for(const segno of [-1,1]){
      const poligono=[];
      for(let j=0;j<3;j++){
        const a=tri[j],b=tri[(j+1)%3];
        if(a.d*segno>=0)poligono.push(a);
        if(a.d*b.d<0)poligono.push(incrocio(a,b));
      }
      for(let k=1;k+1<poligono.length;k++)for(const p of [poligono[0],poligono[k],poligono[k+1]])scrivi(p,segno===1);
    }
  }
  return {origine,pos:pos.map(a=>Float32Array.from(a)),uv:Float32Array.from(tex),toppa:Float32Array.from(stemma),
    indice:Uint16Array.from({length:tex.length/2},(_,i)=>i)};
}
// Nell'atlante originale i lembi erano chiusi nella posa A. Sul nuovo
// sormonto resta la stessa spugna; si aggiunge l'ombra corta del bordo che
// sporge e una luce molto sottile sulla cucitura, nei texel già esistenti.
async function ombraSormonto(tessuto,xyz,indice,uv,normaliBind){
  const {data,info}=await sharp(tessuto.getImage()).removeAlpha().greyscale().raw().toBuffer({resolveWithObject:true});
  for(let i=0;i<indice.length;i+=3){
    const ind=indice.subarray(i,i+3),[a,b,c]=Array.from(ind,j=>v().fromArray(xyz,j*3));
    if((a.z+b.z+c.z)/3<.043||(a.y+b.y+c.y)/3>.98||
        Array.from(ind,j=>normaliBind[j*3+2]).reduce((a,b)=>a+b)/3<.08)continue;
    const [u,v0,w]=Array.from(ind,j=>[uv[2*j]*info.width-.5,uv[2*j+1]*info.height-.5]);
    const bordi=[u,v0,w],x0=Math.max(0,Math.floor(Math.min(...bordi.map(p=>p[0])))-1),x1=Math.min(info.width-1,Math.ceil(Math.max(...bordi.map(p=>p[0])))+1);
    const y0=Math.max(0,Math.floor(Math.min(...bordi.map(p=>p[1])))-1),y1=Math.min(info.height-1,Math.ceil(Math.max(...bordi.map(p=>p[1])))+1);
    const det=(v0[1]-w[1])*(u[0]-w[0])+(w[0]-v0[0])*(u[1]-w[1]);if(!det)continue;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const wa=Math.max(0,((v0[1]-w[1])*(x-w[0])+(w[0]-v0[0])*(y-w[1]))/det);
      const wb=Math.max(0,((w[1]-u[1])*(x-w[0])+(u[0]-w[0])*(y-w[1]))/det),wc=Math.max(0,1-wa-wb);
      const q=a.clone().multiplyScalar(wa).addScaledVector(b,wb).addScaledVector(c,wc).divideScalar(wa+wb+wc);
      const d=q.x-bordoFalda(q),peso=smooth(.045,.13,q.z)*(1-smooth(.83,.96,q.y));
      const ombra=d<0?.42*Math.exp(-((d/.024)**2)):.19*Math.exp(-((d/.006)**2));
      const filo=.065*Math.exp(-(((d-.010)/.006)**2));
      const k=y*info.width+x;data[k]=Math.min(255,Math.round(data[k]*(1+peso*(filo-ombra))));
    }
  }
  return sharp(data,{raw:info}).png().toBuffer();
}
export async function aggiungiVesti({stoffa,pose,documento,scena,access,riposo,nomi,corpo}){
  const matrici=pose.map(p=>scheletroAbito(p.giunture)),urti=pose.map(p=>superficieCorpo(p,corpo));
  for(const dettaglio of ['vicina','lontana']){
    const nome='veste_'+dettaglio;
    const origine=stoffa.getRoot().listMeshes().find(m=>m.getName()==='stoffa_'+dettaglio).listPrimitives()[0];
    const xyz=origine.getAttribute('POSITION').getArray(),indice=origine.getIndices().getArray(),N=xyz.length/3;
    const maniche=appartenenzaManiche(xyz,indice),normaliBind=origine.getAttribute('NORMAL').getArray();
    const posizioni=matrici.map(()=>new Float32Array(xyz.length)),toppa=new Float32Array(N*2).fill(-2);
    for(let i=0;i<N;i++){
      const q=v().fromArray(xyz,3*i),pesi=pesiAbito(q,maniche[i]);
      // Il bordo è largo e inclinato nell'A-pose originale. Sul braccio
      // flesso conserviamo la sua inclinazione e richiudiamo leggermente la
      // bocca della manica sul polso, lasciando passare la mano completa.
      const polsino=smooth(.28,.39,Math.abs(q.x))*(1-smooth(.94,1.15,q.y));
      const centroPolso=v(Math.sign(q.x)*(.477+(.331-.477)*(q.y-.954)/.255),
        q.y,.041+(-.024-.041)*(q.y-.954)/.255);
      const suManica=q.clone().lerp(centroPolso,.17*polsino);
      // Il giro manica segue il cilindro del braccio. Assottiglia la parte
      // sotto l'ascella; il deltoide viene controllato più avanti sul corpo.
      const agioGomito=1-agioDietroGomito(q);
      const spallaManica=agioGomito*smooth(.99,1.23,q.y)*(1-smooth(1.42,1.50,q.y))*maniche[i];
      const asse=segmenti.find(s=>s[0]==='braccio_'+(q.x>0?'l':'r'));
      const sBraccio=Math.max(0,Math.min(1,(q.y-asse[4].y)/(asse[3].y-asse[4].y)));
      const asseBraccio=asse[4].clone().lerp(asse[3],sBraccio);
      suManica.x+=(asseBraccio.x-suManica.x)*.19*spallaManica;
      suManica.z+=(asseBraccio.z-suManica.z)*.18*spallaManica;
      for(let f=0;f<pose.length;f++){
        const risultato=v();
        for(const [nome,peso] of pesi)risultato.addScaledVector(suManica.clone().applyMatrix4(matrici[f][nome]),peso);
        sagomaTronco(risultato,q,maniche[i],pose[f].giunture);
        if(maniche[i]<.01)sagomaFalde(risultato,q,pose[f].giunture,pose[f].seduto);
        const spalla=smooth(1.31,1.45,q.y)*smooth(.08,.15,Math.abs(q.x))*(1-smooth(.26,.32,Math.abs(q.x)));
        risultato.addScaledVector(v(Math.sign(q.x)*.006,.014,0).applyQuaternion(pose[f].giunture.spine_03.rotazione),spalla);
        risultato.toArray(posizioni[f],3*i);
      }
      if(q.z>.058&&q.x>-.02&&q.x<.238&&q.y>1.165&&q.y<1.43)toppa.set([q.x,q.y],2*i);
    }
    for(let f=0;f<pose.length;f++)fuoriDallaPelle(posizioni[f],indice,xyz,urti[f],f===3,maniche);
    for(let j=0;j<N;j++){
      const q=v().fromArray(xyz,3*j),n=v().fromArray(normaliBind,3*j);
      // La fodera ha triangoli molto più grandi dei risvolti e tra due
      // cuciture può passare davanti al diritto quando cambia la curvatura.
      // Tiene il proprio spessore verso l'interno, fino al giro cucito dell'orlo.
      const distanza=Math.hypot(q.x,q.z+.012)||1;
      const dentro=-(n.x*q.x+n.z*(q.z+.012))/distanza;
      const allontana=.057*smooth(.28,.78,dentro)*smooth(.41,.495,q.y)*(1-smooth(.78,.93,q.y));
      if(!allontana)continue;
      for(let f=0;f<pose.length;f++){
        const vettore=v();
        for(const [nome,peso] of pesiAbito(q,maniche[j])){
          const m=matrici[f][nome];
          vettore.addScaledVector(q.clone().addScaledVector(n,allontana).applyMatrix4(m).sub(q.clone().applyMatrix4(m)),peso);
        }
        const arr=posizioni[f];v().fromArray(arr,j*3).add(vettore).toArray(arr,j*3);
      }
    }
    const capo=portafoglio(xyz,indice,origine.getAttribute('TEXCOORD_0').getArray(),toppa,posizioni,normaliBind,pose.map(p=>p.seduto));
    const ns=capo.pos.map(p=>normali(p,capo.indice));
    const sorgente=origine.getMaterial();
    const clona=t=>documento.createTexture(t.getName()).setImage(t.getImage()).setMimeType(t.getMimeType());
    const tessuto=sorgente.getBaseColorTexture(), base=clona(tessuto);
    base.setImage(await ombraSormonto(tessuto,xyz,indice,origine.getAttribute('TEXCOORD_0').getArray(),normaliBind));
    const mat=documento.createMaterial(nome).setBaseColorTexture(base)
      .setMetallicFactor(0).setRoughnessFactor(sorgente.getRoughnessFactor()).setDoubleSided(true);
    if(sorgente.getNormalTexture())mat.setNormalTexture(clona(sorgente.getNormalTexture()));
    if(sorgente.getMetallicRoughnessTexture())mat.setMetallicRoughnessTexture(clona(sorgente.getMetallicRoughnessTexture()));
    const prim=documento.createPrimitive().setMaterial(mat).setIndices(access('SCALAR',capo.indice));
    prim.setAttribute('POSITION',access('VEC3',capo.pos[0])).setAttribute('NORMAL',access('VEC3',ns[0]));
    // Il capo animato del prepartita ha già il bind nella POSITION.
    if(riposo)prim.setAttribute('_RIPOSO',riposo(capo.origine));
    prim.setAttribute('TEXCOORD_0',access('VEC2',capo.uv))
      .setAttribute('TEXCOORD_1',access('VEC2',capo.toppa)).setAttribute('_TESSUTO',access('SCALAR',new Float32Array(capo.indice.length).fill(1)));
    for(let f=1;f<pose.length;f++){
      const target=documento.createPrimitiveTarget(nomi[f-1]);
      for(const [semantic,data] of [['POSITION',capo.pos],['NORMAL',ns]])
        target.setAttribute(semantic,access('VEC3',data[f].map((x,i)=>x-data[0][i])));
      prim.addTarget(target);
    }
    scena.addChild(documento.createNode(nome).setMesh(documento.createMesh(nome).addPrimitive(prim).setWeights(nomi.map(()=>0)).setExtras({targetNames:nomi})));
    console.log(nome,capo.indice.length/3,'triangoli');
  }
}
