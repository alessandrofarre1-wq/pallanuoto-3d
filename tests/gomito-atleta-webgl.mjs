// Interseca la superficie indicizzata con il piano del gomito nel bind.
// L'ordine sul contorno si conserva in posa: un ripiegamento all'interno
// riduce l'area, anche quando il diametro esterno sembra ancora plausibile.
function contorno(T,geo,x) {
  const pos=geo.attributes.position,indici=geo.index.array,unici=new Map();
  for(let n=0;n<indici.length;n+=3)for(let k=0;k<3;k++){
    const a=indici[n+k],b=indici[n+(k+1)%3],xa=pos.getX(a),xb=pos.getX(b);
    if((xa-x)*(xb-x)>=0)continue;
    const t=(x-xa)/(xb-xa),p=new T.Vector3().fromBufferAttribute(pos,a)
      .lerp(new T.Vector3().fromBufferAttribute(pos,b),t);
    unici.set([p.y.toFixed(5),p.z.toFixed(5)].join('/'),{a,b,t,p});
  }
  const bordo=[...unici.values()];
  if(bordo.length<10)throw Error('Sezione del gomito incompleta');
  const centro=bordo.reduce((v,r)=>v.add(r.p),new T.Vector3()).divideScalar(bordo.length);
  const angolo=r=>Math.atan2(r.p.z-centro.z,r.p.y-centro.y);
  return bordo.sort((a,b)=>angolo(a)-angolo(b));
}

function area(T,bordo,superficie) {
  const punti=bordo.map(({a,b,t})=>superficie[a].clone().lerp(superficie[b],t));
  const somma=new T.Vector3(),v=new T.Vector3();
  for(let i=0;i<punti.length;i++)somma.add(v.crossVectors(punti[i],punti[(i+1)%punti.length]));
  return somma.length()*.5;
}

// Stesso materiale HD usato in gara e in replay, con la posizione dopo lo
// skin inviata a un texel per vertice. La variante CPU serve a cuocere la
// riserva seduta. Entrambe devono coincidere in una rotazione con flessione.
export async function verificaGomiti(T,renderer,corpo) {
  // v2.85: la pelle del corpo è pelle-atleta.js (il raccordo del gomito ne è diventato un caso); la scheda grafica deve fare lo stesso conto di pellePunto
  const {pellePunto}=await import('/src/grafica/pelle-atleta.js');
  const {assottigliaBraccia}=await import('/src/grafica/forma-atleta.js');
  const originale=corpo.maglia,rig=originale.skeleton,geo=new T.BufferGeometry();
  const {position,normal,skinIndex,skinWeight}=originale.geometry.attributes;
  for(const [nome,valore] of Object.entries(originale.geometry.attributes))geo.setAttribute(nome,valore);
  const larghezza=256,altezza=Math.ceil(position.count/larghezza);
  const mat=originale.material.clone();
  mat.customProgramCacheKey=()=>'sonda-gomito-dopo-lo-skin';
  mat.onBeforeCompile=sh=>{
    originale.material.onBeforeCompile(sh);
    sh.uniforms.uGonfia={value:0};sh.uniforms.uFisicoAtleta={value:new T.Vector3()};
    sh.uniforms.uFormaAtleta={value:new T.Vector4(0,0,0,0)};
    const fine=sh.vertexShader.lastIndexOf('}');
    sh.vertexShader='varying vec3 letturaGomito;\n'+sh.vertexShader.slice(0,fine)+`
      letturaGomito=transformed;
      ivec2 texel=ivec2(gl_VertexID%256,gl_VertexID/256);
      gl_Position=vec4((vec2(texel)+.5)/vec2(256.,${altezza}.)*2.-1.,0.,1.);gl_PointSize=1.;
    }`;
    sh.fragmentShader='varying vec3 letturaGomito; void main(){gl_FragColor=vec4(letturaGomito,1.);}';
  };
  const punti=new T.Points(geo,mat);
  punti.isSkinnedMesh=true;punti.frustumCulled=false;punti.skeleton=rig;
  punti.bindMatrix=originale.bindMatrix;punti.bindMatrixInverse=originale.bindMatrixInverse;
  const scena=new T.Scene(),camera=new T.Camera();scena.add(punti);
  const prima=renderer.getRenderTarget(),target=new T.WebGLRenderTarget(larghezza,altezza,{type:T.FloatType,depthBuffer:false});
  const dati=new Float32Array(larghezza*altezza*4);
  const bind=[],normali=[],pesi=[],indici=[];
  for(let i=0;i<position.count;i++){
    bind.push(new T.Vector3().fromBufferAttribute(position,i));normali.push(new T.Vector3().fromBufferAttribute(normal,i));
    for(let k=0;k<4;k++){pesi.push(skinWeight.getComponent(i,k));indici.push(skinIndex.getComponent(i,k));}
  }
  // Due cuciture dell'atlante HD: sul vecchio materiale lo stesso punto
  // della pelle passava da zero occlusione al 100% a seconda del triangolo.
  const cavita=originale.geometry.attributes.cavitaAtleta;
  for(const punto of [[-.39655,1.36603,-.11521],[-.42960,1.35701,-.01873]]){
    // v2.70: le braccia sono più sottili (assottigliaBraccia), quindi i due punti del modello si cercano dove li porta la stessa misura.
    const spostato=assottigliaBraccia(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(punto,3)));
    const centro=new T.Vector3().fromBufferAttribute(spostato.getAttribute('position'),0);
    const campioni=bind.flatMap((p,i)=>p.distanceToSquared(centro)<1e-10?[cavita.getX(i)]:[]);
    if(campioni.length<2||Math.max(...campioni)!==Math.min(...campioni))throw Error('Discontinuità di occlusione al gomito HD');
  }
  const sezioni=[contorno(T,originale.geometry,-.5045),contorno(T,originale.geometry,.5050)];
  const areeRiposo=sezioni.map(s=>area(T,s,bind));
  const campioni=[['disteso',0,0,0],['flesso',.3,1.44,.76],['sollevato',1.8,1.8,-1],['chiusura',.83,2.1,1.17]];
  const ossa=rig.bones.map(b=>b.quaternion.clone()),misure={};
  let scartoCpu=0,scartoProtezione=0,maxCorrezione=0;
  try {
    renderer.setRenderTarget(target);
    for(const [nome,spalla,piega,torsione] of campioni){
      for(const [lato,segno] of [['S',1],['D',-1]]){
        const braccio=corpo.ossa['brac'+lato],avam=corpo.ossa['avam'+lato];
        braccio.quaternion.copy(ossa[rig.bones.indexOf(braccio)]).multiply(new T.Quaternion().setFromEuler(new T.Euler(0,0,segno*spalla)));
        avam.quaternion.copy(ossa[rig.bones.indexOf(avam)]).multiply(new T.Quaternion().setFromEuler(new T.Euler(segno*torsione,0,segno*piega)));
      }
      corpo.radice.updateWorldMatrix(true,true);originale.updateMatrixWorld(true);rig.update();
      renderer.render(scena,camera);renderer.readRenderTargetPixels(target,0,0,larghezza,altezza,dati);
      const matrici=rig.bones.map((b,k)=>new T.Matrix4().multiplyMatrices(originale.bindMatrixInverse,b.matrixWorld)
        .multiply(rig.boneInverses[k]).multiply(originale.bindMatrix));
      const lineare=[],gpu=[],X=matrici.map(m=>m.elements),fuori=[0,0,0];
      for(let i=0;i<bind.length;i++){
        if(dati[4*i+3]!==1)throw Error('Vertice HD non elaborato nel test dei gomiti');
        const base=originale.applyBoneTransform(i,bind[i].clone()),esito=base.clone();
        pellePunto(corpo.pelle,bind[i].toArray(),bind[i].toArray(),normali[i].toArray(),X,indici,pesi,i,fuori,null);esito.fromArray(fuori);
        const letto=new T.Vector3().fromArray(dati,i*4);
        scartoCpu=Math.max(scartoCpu,letto.distanceTo(esito));
        const correzione=base.distanceTo(letto);
        // v2.85: restano com'erano le mani (oltre il polso) e tutto il corpo a braccio disteso; polso e spalla ora girano con l'osso come il gomito
        if(Math.abs(bind[i].x)>.72||nome==='disteso')scartoProtezione=Math.max(scartoProtezione,correzione);
        maxCorrezione=Math.max(maxCorrezione,correzione);lineare.push(base);gpu.push(letto);
      }
      const aree=sezioni.map((s,k)=>[area(T,s,lineare)/areeRiposo[k],area(T,s,gpu)/areeRiposo[k]]);
      misure[nome]=aree.map(([a,b])=>[+(a*100).toFixed(1),+(b*100).toFixed(1)]);
      for(const [a,b] of aree){
        if(!Number.isFinite(b)||b<.48||b>1.3||b+.005<a)throw Error('Sezione del gomito in '+nome+': '+JSON.stringify(misure[nome]));
        if(nome!=='disteso'&&a<.83&&b<a+.05)throw Error('Il raccordo non conserva il volume in '+nome);
      }
    }
    if(!(scartoCpu<.000015&&scartoProtezione<.000015&&maxCorrezione>.008))
      throw Error('Pelle HD diversa dal conto in JS o modifica delle mani: '+JSON.stringify({scartoCpu,scartoProtezione,maxCorrezione}));
    return {areePercentuali:misure,erroreBakeMm:scartoCpu*1000,erroreZoneProtetteMm:scartoProtezione*1000};
  }finally{
    rig.bones.forEach((b,k)=>b.quaternion.copy(ossa[k]));corpo.radice.updateWorldMatrix(true,true);rig.update();
    renderer.setRenderTarget(prima);target.dispose();mat.dispose();geo.dispose();
  }
}
