// SEZIONI DELLA PELLE (v2.85; Ale, 31/12: «è come se i corpi per te fossero dei palloncini riempiti d'aria che se si arrotolano si restringono … Una spalla
// invece è attaccata al resto del corpo» e «il gomito non si piega in quel modo e non si assottiglia»).
// Si legge dalla scheda grafica dove finisce ogni punto della pelle dopo le ossa (lo stesso materiale della partita e dei replay) e si misura, anello per
// anello lungo braccia e gambe, quanta carne resta attorno alle ossa rispetto al corpo a riposo. Un braccio vero che ruota o si piega non si assottiglia
// e non diventa un nastro. Per ogni anello:
// «spessore»: la distanza media dei punti dell'anello dal suo osso, divisa per quella a riposo (sotto 1 = strizzato);
// «sottile»: lo stesso per il decimo dei punti più vicini all'osso (basso con lo spessore alto = schiacciato a nastro da un lato);
// «area» e «tondo»: la sezione dell'anello e la sua forma (calano anche in una piega vera, dove la pelle si ripiega: sono solo indicative).
// Dove un arto è piegato, i punti dalla parte interna della piega non contano: lì la pelle si ripiega dentro l'arto e non si vede (ascella, incavo
// del gomito, inguine, dietro il ginocchio). Contano il fuori e i fianchi, che è dove un arto strizzato si vede.
// Gira nella pagina del gioco: lo usano tests/pelle.mjs e strumenti/sonda-pelle.mjs.

// gli anelli: tagli del corpo a riposo con piani perpendicolari all'osso. [nome, osso, osso dopo, frazioni lungo l'osso, raggio entro cui cercare]
export const TAGLI=[
  ['spalla','upperarm','lowerarm',[.04,.12,.2],.13],
  ['braccio','upperarm','lowerarm',[.35,.5,.65],.11],
  ['gomito','upperarm','lowerarm',[.88,.96],.09],
  ['gomito','lowerarm','hand',[.06,.14],.09],
  ['avambraccio','lowerarm','hand',[.3,.5,.7],.08],
  ['polso','lowerarm','hand',[.88,.96],.07],
  ['anca','thigh','calf',[.24,.31],.17],
  ['coscia','thigh','calf',[.4,.6],.15],
  ['ginocchio','thigh','calf',[.9,.97],.12],
  ['ginocchio','calf','foot',[.05,.12],.12],
  ['polpaccio','calf','foot',[.3,.5,.7],.11],
  ['caviglia','calf','foot',[.9,.97],.08],
];

// le ossa di un arto, in fila, con davanti il pezzo di busto a cui è attaccato: servono per capire da che parte è piegato
const CATENE=[['clavicle','upperarm','lowerarm','hand','presa'],['sopra','thigh','calf','foot','ball']];
const SOPRA=.2;      // un punto del bacino a questa altezza sopra l'anca: a riposo busto e coscia sono in fila
export const PIEGA=Object.freeze({ da:.35, dentro:.25, decimo:.1 });   // piega oltre circa 20 gradi; quanto un punto deve stare dalla parte interna per non contare
const sulSegmento=(T,p,a,b,out)=>{const ab=out.subVectors(b,a),t=Math.max(0,Math.min(1,ab.dot(new T.Vector3().subVectors(p,a))/ab.lengthSq()));return out.multiplyScalar(t).add(a);};
// dove sono le ossa a riposo, per nome (nello spazio del modello)
export function ossaRiposo(T,corpo){
  const m=corpo.maglia,sk=m.skeleton,inv=new T.Matrix4().copy(m.bindMatrix).invert(),out={};
  sk.bones.forEach((b,k)=>{out[b.name]=new T.Vector3().setFromMatrixPosition(new T.Matrix4().copy(sk.boneInverses[k]).invert()).applyMatrix4(inv);});
  for(const l of ['l','r'])out['sopra_'+l]=out['thigh_'+l].clone().add(new T.Vector3(0,SOPRA,0));
  return out;
}
// dove sono adesso (stesso spazio dei punti letti dalla scheda grafica)
export function ossaPosa(T,corpo){
  const m=corpo.maglia,sk=m.skeleton,out={};m.updateMatrixWorld(true);
  for(const b of sk.bones)out[b.name]=new T.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(m.bindMatrixInverse);
  // il punto sopra l'anca va con il bacino
  const fermo=corpo.pelleRiposo||(corpo.pelleRiposo=ossaRiposo(T,corpo)),k=sk.bones.findIndex(b=>b.name==='pelvis');
  for(const l of ['l','r'])out['sopra_'+l]=fermo['sopra_'+l].clone().applyMatrix4(m.bindMatrix).applyMatrix4(sk.boneInverses[k]).applyMatrix4(sk.bones[k].matrixWorld).applyMatrix4(m.bindMatrixInverse);
  return out;
}
// T: three; corpo: p.mesh.corpo di un giocatore qualsiasi (la geometria e lo scheletro a riposo sono gli stessi per tutti)
export function anelliPelle(T,corpo){
  const m=corpo.maglia,geo=corpo.geometriaCompleta||m.geometry,pos=geo.attributes.position,ind=geo.index.array,sk=m.skeleton;
  const SI=geo.attributes.skinIndex,SW=geo.attributes.skinWeight,inv=new T.Matrix4().copy(m.bindMatrix).invert();
  const dove=nome=>{const k=sk.bones.findIndex(b=>b.name===nome);if(k<0)throw Error('osso assente: '+nome);return new T.Vector3().setFromMatrixPosition(new T.Matrix4().copy(sk.boneInverses[k]).invert()).applyMatrix4(inv);};
  const peso=(i,quali)=>{let s=0;for(let k=0;k<4;k++)if(quali.has(SI.getComponent(i,k)))s+=SW.getComponent(i,k);return s;};
  const P=i=>new T.Vector3().fromBufferAttribute(pos,i),out=[],rotti=[];
  for(const [nome,osso,dopo,fraz,raggio] of TAGLI)for(const lato of ['l','r']){
    const o=dove(osso+'_'+lato),fine=dove(dopo+'_'+lato),a=fine.clone().sub(o),L=a.length();a.divideScalar(L);
    // solo la pelle di questo arto: almeno metà del peso sulle sue ossa (o su quella che lo porta)
    const quali=new Set(sk.bones.map((b,k)=>[b,k]).filter(([b])=>b.name.endsWith('_'+lato)&&/^(clavicle|upperarm|lowerarm|hand|thigh|calf|foot|ball)_/.test(b.name)).map(x=>x[1]));
    if(osso==='thigh')quali.add(sk.bones.findIndex(b=>b.name==='pelvis'));
    const u=new T.Vector3(0,0,1).cross(a).normalize(),v=a.clone().cross(u);
    for(const s of fraz){
      const c0=o.clone().addScaledVector(a,s*L),visti=new Map();
      for(let n=0;n<ind.length;n+=3)for(let k=0;k<3;k++){
        const ia=ind[n+k],ib=ind[n+(k+1)%3],pa=P(ia),pb=P(ib),da=pa.clone().sub(c0).dot(a),db=pb.clone().sub(c0).dot(a);
        if(da*db>=0)continue;
        const t=da/(da-db),p=pa.lerp(pb,t);if(p.distanceTo(c0)>raggio||peso(ia,quali)<.5||peso(ib,quali)<.5)continue;
        const d=p.sub(c0);visti.set(Math.min(ia,ib)+'/'+Math.max(ia,ib),{a:ia,b:ib,t,x:d.dot(u),y:d.dot(v)});
      }
      // in ordine attorno al centro della sezione (l'osso non passa sempre nel mezzo)
      const giro=[...visti.values()],cx=giro.reduce((q,g)=>q+g.x,0)/(giro.length||1),cy=giro.reduce((q,g)=>q+g.y,0)/(giro.length||1);let buco=0;
      for(const g of giro)g.ang=Math.atan2(g.y-cy,g.x-cx);
      giro.sort((x,y)=>x.ang-y.ang);
      for(let k=0;k<giro.length;k++){const d=((giro[(k+1)%giro.length].ang-giro[k].ang)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);buco=Math.max(buco,d);}
      if(giro.length<8||buco>1.4){rotti.push(`${nome} ${osso}_${lato} a ${s}: ${giro.length} punti, buco di ${(buco*57.3).toFixed(0)} gradi`);continue;}
      const catena=CATENE[/arm|hand/.test(osso)?0:1];
      out.push({nome,osso:osso+'_'+lato,s,giro,catena:catena.map(n=>n+'_'+lato),k:catena.indexOf(osso)});
    }
  }
  if(rotti.length)throw Error('anelli che non si chiudono: '+rotti.join(' · '));
  const riposo=Array.from({length:pos.count},(_,i)=>P(i));
  const fermo=ossaRiposo(T,corpo);
  const q=new T.Vector3();
  for(const A of out){A.riposo=forma(T,A,riposo);A.carne=A.giro.map(({a,b,t})=>{const p=riposo[a].clone().lerp(riposo[b],t);return p.distanceTo(sulSegmento(T,p,fermo[A.catena[A.k]],fermo[A.catena[A.k+1]],q));});}
  return out;
}

// area (somma dei triangoli attorno al centro: un ripiegamento all'interno la riduce) e rapporto fra lato corto e lato lungo della sezione
function forma(T,A,sup){
  const pts=A.giro.map(({a,b,t})=>sup[a].clone().lerp(sup[b],t)),n=pts.length,c=pts.reduce((s,p)=>s.add(p),new T.Vector3()).divideScalar(n);
  const somma=new T.Vector3(),w=new T.Vector3();let xx=0,yy=0,zz=0,xy=0,xz=0,yz=0;
  for(let i=0;i<n;i++){
    const p=pts[i].sub(c);xx+=p.x*p.x;yy+=p.y*p.y;zz+=p.z*p.z;xy+=p.x*p.y;xz+=p.x*p.z;yz+=p.y*p.z;
  }
  for(let i=0;i<n;i++)somma.add(w.crossVectors(pts[i],pts[(i+1)%n]));
  // i due lati della sezione: le due direzioni in cui i punti sono più sparsi (matrice simmetrica 3×3, tre radici in forma chiusa)
  const q=(xx+yy+zz)/3,p1=xy*xy+xz*xz+yz*yz,p2=(xx-q)**2+(yy-q)**2+(zz-q)**2+2*p1,pp=Math.sqrt(p2/6)||1e-12;
  const b=[(xx-q)/pp,xy/pp,xz/pp,(yy-q)/pp,yz/pp,(zz-q)/pp],det=b[0]*(b[3]*b[5]-b[4]*b[4])-b[1]*(b[1]*b[5]-b[4]*b[2])+b[2]*(b[1]*b[4]-b[3]*b[2]);
  const fi=Math.acos(Math.max(-1,Math.min(1,det/2)))/3,l1=q+2*pp*Math.cos(fi),l3=q+2*pp*Math.cos(fi+2*Math.PI/3),l2=3*q-l1-l3;
  return {area:somma.length()/2,tondo:Math.sqrt(Math.max(0,l2)/Math.max(1e-12,l1))};
}

// lettore: i punti della pelle dopo le ossa, presi dalla scheda grafica con il materiale vero. leggi(corpo) → vettori nello spazio del modello
// disegna: il vero renderer.render, per chi nel frattempo l'ha spento per fare prima
export function lettorePelle(T,renderer,corpo,disegna=renderer.render.bind(renderer),chiave='sonda-pelle-dopo-le-ossa'){
  const base=corpo.maglia,geoV=corpo.geometriaCompleta||base.geometry,geo=new T.BufferGeometry();
  for(const [nome,valore] of Object.entries(geoV.attributes))geo.setAttribute(nome,valore);
  const n=geoV.attributes.position.count,larghezza=256,altezza=Math.ceil(n/larghezza);
  const mat=base.material.clone();
  mat.customProgramCacheKey=()=>chiave;
  mat.onBeforeCompile=sh=>{
    base.material.onBeforeCompile(sh);
    // senza le corporature: si confronta con il corpo a riposo di tutti
    sh.uniforms.uGonfia={value:0};sh.uniforms.uFisicoAtleta={value:new T.Vector3()};sh.uniforms.uFormaAtleta={value:new T.Vector4(0,0,0,0)};
    const fine=sh.vertexShader.lastIndexOf('}');
    sh.vertexShader='varying vec3 letturaPelle;\n'+sh.vertexShader.slice(0,fine)+`
      letturaPelle=transformed;
      ivec2 texel=ivec2(gl_VertexID%256,gl_VertexID/256);
      gl_Position=vec4((vec2(texel)+.5)/vec2(256.,${altezza}.)*2.-1.,0.,1.);gl_PointSize=1.;
    }`;
    sh.fragmentShader='varying vec3 letturaPelle; void main(){gl_FragColor=vec4(letturaPelle,1.);}';
  };
  const punti=new T.Points(geo,mat);punti.isSkinnedMesh=true;punti.frustumCulled=false;
  const scena=new T.Scene(),camera=new T.Camera();scena.add(punti);
  const target=new T.WebGLRenderTarget(larghezza,altezza,{type:T.FloatType,depthBuffer:false}),dati=new Float32Array(larghezza*altezza*4);
  const sup=Array.from({length:n},()=>new T.Vector3());
  return {
    leggi(C){
      const m=C.maglia,prima=renderer.getRenderTarget();
      punti.skeleton=m.skeleton;punti.bindMatrix=m.bindMatrix;punti.bindMatrixInverse=m.bindMatrixInverse;
      m.updateMatrixWorld(true);m.skeleton.update();
      renderer.setRenderTarget(target);disegna(scena,camera);renderer.readRenderTargetPixels(target,0,0,larghezza,altezza,dati);renderer.setRenderTarget(prima);
      for(let i=0;i<n;i++){if(dati[4*i+3]!==1)throw Error('punto della pelle non letto: '+i);sup[i].set(dati[4*i],dati[4*i+1],dati[4*i+2]);}
      return sup;
    },
    chiudi(){target.dispose();mat.dispose();geo.dispose();},
  };
}

// per ogni anello, rispetto al riposo (1 = come a riposo). ossa: ossaPosa(T,corpo) dello stesso istante
export function misuraPelle(T,anelli,sup,ossa){
  const q=new T.Vector3(),r=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
  return anelli.map(A=>{
    const f=forma(T,A,sup),nodi=A.catena.map(n=>ossa[n]),c=A.s>.5?A.k+1:A.k;
    // la giuntura più vicina all'anello: se è piegata, da che parte è l'interno della piega
    let dentro=null;
    if(c>0&&c+1<nodi.length){u.subVectors(nodi[c-1],nodi[c]).normalize();v.subVectors(nodi[c+1],nodi[c]).normalize();u.add(v);if(u.length()>PIEGA.da)dentro=u.normalize();}
    const tutti=[],fuori=[];
    A.giro.forEach(({a,b,t},k)=>{
      const p=r.copy(sup[a]).lerp(sup[b],t);sulSegmento(T,p,nodi[A.k],nodi[A.k+1],q);const d=p.sub(q).length(),x=d/A.carne[k];
      tutti.push(x);if(!dentro||p.dot(dentro)<PIEGA.dentro*d)fuori.push(x);
    });
    const vale=(fuori.length>=6?fuori:tutti).sort((x,y)=>x-y),decimo=Math.max(1,Math.round(vale.length*PIEGA.decimo));
    return {nome:A.nome,osso:A.osso,s:A.s,area:f.area/A.riposo.area,tondo:f.tondo/A.riposo.tondo,spessore:vale.reduce((x,y)=>x+y,0)/vale.length,sottile:vale.slice(0,decimo).reduce((x,y)=>x+y,0)/decimo};
  });
}
