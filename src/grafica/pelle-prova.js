// LA PELLE PROVATA SULLA SCHEDA GRAFICA VERA (v2.91; Ale, 1/1, dal tablet: «Guarda cosa vedo», i corpi dei giocatori erano triangoli sparsi).
// La pelle (pelle-atleta.js) è un conto fatto dalla scheda grafica. Qui e nelle prove lo fa giusto, ma una scheda che non ho può sbagliarlo, e allora il
// corpo va in pezzi. Quindi il gioco non si fida: appena il modello è pronto, prima di disegnare un solo giocatore, mette un corpo in due pose con braccia e
// gambe girate e piegate, fa fare il conto alla scheda con il programma vero del corpo (un punto della pelle per ogni puntino di un'immagine fuori
// schermo) e lo confronta con lo stesso conto fatto in JS (pellePunto). Se non coincidono PELLE_SCHEDA.semplice = true: tutti i corpi e gli accappatoi sono
// disegnati con il passo di three, com'erano prima della v2.85. Meglio una spalla meno bella che un corpo a pezzi.
// LA PELLE NON SI BUTTA PER UN DUBBIO (Ale: «Io non vorrei che "buttassi" il lavoro fatto con la pelle»): prima si fa la stessa misura con il passo di three,
// che ogni scheda sa fare. Se nemmeno quella torna, è la lettura che su questo dispositivo non funziona, non la pelle: la pelle resta («non misurabile»).
// Si passa al disegno semplice solo quando la lettura funziona e il conto della pelle è diverso.
// L'esito si legge in Opzioni → Prova del tocco (riga «corpi») e in window.__pallanuoto.pelle.
// Per provarlo: ?pelle=semplice accende il disegno di three senza misurare; ?pelle=guasta fa sbagliare apposta il conto alla scheda (deve accorgersene);
// ?pelle=cieca fa sbagliare la lettura (la pelle deve restare).
import * as THREE from 'three';
import { PELLE_SCHEDA, pellePunto } from './pelle-atleta.js';

export const PROVA_PELLE=Object.freeze({
  ogni:5,                   // si confronta un punto della pelle ogni tanti
  scartoMm:2,               // millesimi di unità del modello (circa millimetri) fra la scheda e il conto in JS: qui sono 0,1, cioè la grana della lettura; una scheda che sbaglia ne fa centinaia
  largo:256,                // puntini per riga dell'immagine fuori schermo
  campo:4,                  // i punti stanno fra -campo e +campo unità del modello: due byte per numero, 0,12 millesimi di grana
  // le pose: quanto girano (radianti, attorno ai tre assi dell'osso) braccio, avambraccio, mano, coscia, stinco e piede; a sinistra allo specchio
  pose:Object.freeze([
    Object.freeze({brac:[.5,.9,1.5],avam:[-1.1,.2,1.6],mano:[.6,.3,-.4],coscia:[-.9,.7,.5],gamba:[1.3,-.6,.2],piede:[-.4,.5,.3]}),
    Object.freeze({brac:[-.8,-1.2,.6],avam:[1.2,-.3,.9],mano:[-.5,-.6,.5],coscia:[.6,-.9,-.7],gamba:[.9,.8,-.3],piede:[.5,-.4,-.5]}),
  ]),
});

// il nome della scheda grafica, per chi deve capire da una foto su che dispositivo gira il gioco
function nomeScheda(gl){
  try{ const e=gl.getExtension('WEBGL_debug_renderer_info');return String(gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)||'').slice(0,80); }catch{ return ''; }
}

// corpo: quello di un giocatore (corpo.js). scelta, dall'indirizzo e solo per le prove: 'semplice' | 'guasta' | 'cieca' | ''. Torna PELLE_SCHEDA
export function provaPelle(renderer,corpo,scelta=''){
  const S=PELLE_SCHEDA;
  if(S.provata)return S;
  S.provata=true;S.scheda=nomeScheda(renderer.getContext());
  if(scelta==='semplice'){S.semplice=true;S.motivo='scelto';return S;}
  if(scelta==='guasta')S.guasta=true;
  const maglia=corpo?.maglia;
  if(!maglia?.skeleton||!corpo.pelle){S.provata=false;return S;}
  const P=PROVA_PELLE,rig=maglia.skeleton,geoV=corpo.geometriaCompleta||maglia.geometry,at=geoV.attributes,n=at.position.count,alto=Math.ceil(n/P.largo);
  const geo=new THREE.BufferGeometry();for(const [nome,valore] of Object.entries(at))geo.setAttribute(nome,valore);
  const voce={value:0};
  // il programma vero del corpo, con i punti messi uno per puntino; con «semplice» è quello di three, senza la pelle: serve a sapere se la lettura funziona
  const materiale=semplice=>{
    const mat=maglia.material.clone();
    mat.customProgramCacheKey=()=>'prova-della-pelle'+(semplice?'-senza':'');
    mat.transparent=false;mat.blending=THREE.NoBlending;mat.depthTest=false;mat.depthWrite=false;
    mat.onBeforeCompile=sh=>{
      const era=S.semplice;S.semplice=semplice;
      try{ maglia.material.onBeforeCompile(sh); }finally{ S.semplice=era; }
      // senza le corporature: si confronta con il corpo a riposo
      sh.uniforms.uGonfia={value:0};sh.uniforms.uFisicoAtleta={value:new THREE.Vector3()};sh.uniforms.uFormaAtleta={value:new THREE.Vector4(0,0,0,0)};sh.uniforms.provaVoce=voce;
      const fine=sh.vertexShader.lastIndexOf('}');
      sh.vertexShader='varying highp vec3 provaPunto;\n'+sh.vertexShader.slice(0,fine)+`
        provaPunto=transformed;
        gl_Position=vec4((vec2(float(gl_VertexID%${P.largo}),float(gl_VertexID/${P.largo}))+.5)/vec2(${P.largo}.,${alto}.)*2.-1.,0.,1.);gl_PointSize=1.;
      }`;
      // un numero per passata, in due byte; il terzo dice che il puntino è stato scritto
      sh.fragmentShader=`varying highp vec3 provaPunto; uniform float provaVoce;
        void main(){ highp float v=provaVoce<.5?provaPunto.x:provaVoce<1.5?provaPunto.y:provaPunto.z,u=clamp((v+${P.campo}.)/${2*P.campo}.,0.,1.)*255.;
          gl_FragColor=vec4(floor(u)/255.,fract(u),1.,1.); }`;
    };
    return mat;
  };
  const punti=new THREE.Points(geo,maglia.material);punti.isSkinnedMesh=true;punti.frustumCulled=false;
  punti.skeleton=rig;punti.bindMatrix=maglia.bindMatrix;punti.bindMatrixInverse=maglia.bindMatrixInverse;
  const scena=new THREE.Scene(),camera=new THREE.Camera();scena.add(punti);
  const target=new THREE.WebGLRenderTarget(P.largo,alto,{depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),dati=new Uint8Array(P.largo*alto*4);
  const prima=renderer.getRenderTarget(),colore=renderer.getClearColor(new THREE.Color()),alfa=renderer.getClearAlpha();
  const ossa=['brac','avam','mano','coscia','gamba','piede'].flatMap(k=>[['S',1],['D',-1]].map(([l,s])=>[corpo.ossa[k+l],k,s])).filter(([o])=>o),q0=ossa.map(([o])=>o.quaternion.clone());
  const campioni=[];for(let i=0;i<n;i+=P.ogni)campioni.push(i);
  const giunti=new Float32Array(4),pesi=new Float32Array(4),letto=[0,0,0],fuori=[0,0,0],e=new THREE.Euler(),q=new THREE.Quaternion(),m=new THREE.Matrix4();
  // il conto della scheda contro quello in JS, nelle pose di prova: lo scarto più grande e quanti puntini non sono stati scritti
  const misura=semplice=>{
    const mat=materiale(semplice);punti.material=mat;
    let scarto=0,nonLetti=0;
    try{
      for(const posa of P.pose){
        ossa.forEach(([o,k,s],j)=>{const [x,y,z]=posa[k];o.quaternion.copy(q0[j]).multiply(q.setFromEuler(e.set(x,s*y,s*z)));});
        corpo.radice.updateWorldMatrix(true,true);maglia.updateMatrixWorld(true);rig.update();
        const X=rig.bones.map((b,k)=>m.multiplyMatrices(maglia.bindMatrixInverse,b.matrixWorld).multiply(rig.boneInverses[k]).multiply(maglia.bindMatrix).toArray());
        const gpu=new Float32Array(campioni.length*3);
        for(let c=0;c<3;c++){
          voce.value=c;renderer.clear();renderer.render(scena,camera);renderer.readRenderTargetPixels(target,0,0,P.largo,alto,dati);
          campioni.forEach((i,k)=>{ if(dati[4*i+2]!==255){nonLetti++;gpu[3*k+c]=NaN;}else gpu[3*k+c]=(dati[4*i]+dati[4*i+1]/255)/255*2*P.campo-P.campo+(scelta==='cieca'?1:0); });
        }
        campioni.forEach((i,k)=>{
          for(let w=0;w<4;w++){giunti[w]=at.skinIndex.getComponent(i,w);pesi[w]=at.skinWeight.getComponent(i,w);}
          letto[0]=at.position.getX(i);letto[1]=at.position.getY(i);letto[2]=at.position.getZ(i);
          if(semplice){     // le ossa da sole, come fa three
            fuori[0]=fuori[1]=fuori[2]=0;
            for(let w=0;w<4;w++){const peso=pesi[w];if(!(peso>0))continue;const M=X[giunti[w]];for(let r=0;r<3;r++)fuori[r]+=peso*(M[r]*letto[0]+M[4+r]*letto[1]+M[8+r]*letto[2]+M[12+r]);}
          }else pellePunto(corpo.pelle,letto,letto,[at.normal.getX(i),at.normal.getY(i),at.normal.getZ(i)],X,giunti,pesi,0,fuori,null);
          const d=Math.hypot(gpu[3*k]-fuori[0],gpu[3*k+1]-fuori[1],gpu[3*k+2]-fuori[2]);
          if(!(d<=scarto))scarto=d;      // anche «non un numero» resta
        });
      }
    }finally{ mat.dispose(); }
    return {mm:Number.isFinite(scarto)?Math.round(scarto*1e5)/100:null,giusto:!nonLetti&&scarto*1000<=P.scartoMm,nonLetti};
  };
  try{
    renderer.setRenderTarget(target);renderer.setClearColor(0x000000,0);
    // prima la lettura: se la scheda non restituisce nemmeno il passo di three, la misura non dice niente sulla pelle e la pelle resta com'è
    let lettura=null;
    try{ lettura=misura(true); }catch(err){ console.warn('Prova della pelle: la lettura dalla scheda grafica non riesce',err); }
    S.letturaMm=lettura?lettura.mm:null;
    if(!lettura?.giusto)S.motivo='non misurabile';
    else{
      let pelle=null;
      try{ pelle=misura(false); }catch(err){ console.warn('Prova della pelle non riuscita',err); }
      S.scartoMm=pelle?pelle.mm:null;
      if(!pelle){S.semplice=true;S.motivo='errore';}
      else if(pelle.nonLetti){S.semplice=true;S.motivo='non letta';}
      else if(!pelle.giusto){S.semplice=true;S.motivo='conto diverso';}
    }
  }finally{
    ossa.forEach(([o],j)=>o.quaternion.copy(q0[j]));corpo.radice.updateWorldMatrix(true,true);rig.update();
    renderer.setRenderTarget(prima);renderer.setClearColor(colore,alfa);target.dispose();geo.dispose();
  }
  if(S.semplice)console.warn(`Questa scheda grafica (${S.scheda}) non disegna bene la pelle nuova (${S.motivo}, scarto ${S.scartoMm} mm): i corpi usano il disegno semplice`);
  return S;
}
// la riga per Opzioni → Prova del tocco
export function rigaPelle(){
  const S=PELLE_SCHEDA,mm=x=>x==null?'—':String(x).replace('.',',');
  const come=!S.provata?'non provati':S.semplice?`semplici (${S.motivo})`:S.motivo?`completi (${S.motivo})`:'completi';
  return `corpi ${come} · scarto ${mm(S.scartoMm)} mm · lettura ${mm(S.letturaMm)} mm · ${S.scheda||'scheda —'}`;
}
