import * as THREE from 'three';
import { ombraCorpi } from './sottacqua.js';
// Luce riflessa dalla vasca all'aperto. Questa scatola viene disegnata soltanto
// durante la precalcolazione: in partita tutti i materiali riusano la stessa mappa.
// v1.47: ogni impianto ha i suoi toni (grafica/impianti.js); senza toni restano i numeri di sempre, scritti uguali nel programma.
export const TONI_MARE=Object.freeze({ acquaBassa:'0.055,0.27,0.32', bordo:'0.81,0.84,0.78', orizzonte:'0.94,1.15,1.28',
  zenit:'0.23,0.53,0.95', tribuna:'0.16,0.24,0.31', alone:'1.7,1.35,0.91' });
// Orientamento delle aperture nell'ambiente riflesso. Le testate guardano lungo X,
// le tribune lungo Z. Lo stesso cubo precalcolato serve calotte, pelle e metalli.
const APERTURE = {
  'foro-italico': {laterali:1, testate:0}, storica:{laterali:1, testate:0},
  bianchi:{laterali:1, testate:0, oblo:true}, scandone:{laterali:.18, testate:1},
  monumentale:{laterali:.55, testate:.75}, palazzetto:{laterali:.7, testate:.25},
  arena:{laterali:0, testate:0},
};
function ambienteDellaVasca(renderer,t=TONI_MARE,id='mare'){
  const sala=APERTURE[id];
  const pmrem=new THREE.PMREMGenerator(renderer);
  const fondale=new THREE.Scene();
  const geo=new THREE.BoxGeometry(2,2,2);
  const cielo=new THREE.ShaderMaterial({
    side:THREE.BackSide,
    uniforms:{uSala:{value:!!sala},uOblo:{value:!!sala?.oblo},
      uFinestre:{value:new THREE.Vector2(sala?.laterali||0,sala?.testate||0)}},

    vertexShader:`varying vec3 direzione;
      void main(){
        direzione=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader:`varying vec3 direzione;
      uniform bool uSala, uOblo;
      uniform vec2 uFinestre;
      float vetrata(vec3 direzioneParete, bool rotonda){
        // Una maschera per le finestre alte sul muro visto dal centro della vasca.
        float profondita=max(.01,abs(direzioneParete.z));
        vec2 muro=direzioneParete.xy/profondita;
        float modulo=fract(muro.x*(rotonda?2.45:3.20)+.5)-.5;
        float fronte=smoothstep(.35,.68,profondita);
        if(rotonda){
          float r=length(vec2(modulo*2.7,(muro.y-.46)*4.1));
          return fronte*(1.-smoothstep(.76,1.,r));
        }
        float telaio=1.-smoothstep(.37,.48,abs(modulo));
        return fronte*telaio*smoothstep(.18,.24,muro.y)*(1.-smoothstep(.64,.74,muro.y));
      }
      void main(){
        vec3 d=normalize(direzione);
        // Il bordo chiaro si riflette radente, la vasca manda luce turchese dal basso.
        vec3 sotto=mix(vec3(${t.acquaBassa}),vec3(${t.bordo}),smoothstep(-0.49,-0.05,d.y));
        vec3 sopra=mix(vec3(${t.orizzonte}),vec3(${t.zenit}),smoothstep(0.0,0.9,d.y));
        vec3 luce=mix(sotto,sopra,smoothstep(-0.035,0.035,d.y));
        // La tribuna lontana spezza la fascia del bordo. Il cielo si schiarisce
        // attorno al sole; il riflesso puntuale viene già dalla luce direzionale.
        float tribuna=smoothstep(0.28,0.85,-d.z)*(1.0-smoothstep(0.02,0.18,abs(d.y-0.045)));
        luce=mix(luce,vec3(${t.tribuna}),tribuna*0.68);
        float alone=pow(max(0.0,dot(d,normalize(vec3(-10.0,30.0,14.0)))),16.0);
        if(uSala){
          // In sala il bianco sulle superfici lucide proviene dai vetri e dalle
          // file di illuminazione, con zone più scure fra una campata e l'altra.
          // Alla Bianchi gli oblò sono soltanto sulla parete sud (Z positivo).
          float lato=uOblo && d.z<0. ? 0. : uFinestre.x;
          float finestre=max(lato*vetrata(d,uOblo),uFinestre.y*vetrata(d.zyx,false));
          float soffitto=smoothstep(.08,.58,d.y);
          luce*=1.-.44*soffitto;
          vec2 volta=d.xz/max(d.y,.02);
          float lampade=(1.-smoothstep(.035,.12,abs(abs(volta.y)-.54)))
            *(1.-smoothstep(.55,1.18,abs(volta.x)))*soffitto;
          luce+=vec3(1.70,1.86,1.92)*finestre+vec3(1.46,1.34,1.12)*lampade;
          alone*=.27;
        }
        gl_FragColor=vec4(luce+vec3(${t.alone})*alone,1.0);
      }`,
  });
  fondale.add(new THREE.Mesh(geo,cielo));
  const ambiente=pmrem.fromScene(fondale);
  geo.dispose(); cielo.dispose(); pmrem.dispose();
  return ambiente;
}

export function illuminaArena(renderer,scene){
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.0;
  const ambiente=ambienteDellaVasca(renderer);
  scene.environment=ambiente.texture;
  scene.environmentIntensity=0.54;
  scene.userData.ambiente=ambiente;
  const riempimento=new THREE.DirectionalLight(0xb6ddf2,0.57);
  riempimento.position.set(8,9,-12); scene.add(riempimento);
  scene.userData.riempimento=riempimento;
}
// Cambio d'impianto: nuova luce riflessa con i toni dell'impianto, la precedente si libera.
export function rigeneraAmbiente(renderer,scene,toni,id){
  const ambiente=ambienteDellaVasca(renderer,toni,id);
  scene.userData.ambiente?.dispose();
  scene.environment=ambiente.texture; scene.userData.ambiente=ambiente;
}

// Il sole arriva da (-10,30,14). All'ingresso in acqua il raggio si avvicina
// alla verticale (indice 1,33). L'ombra si posa sulle piastrelle, dietro le gambe.
const direzioneSole=new THREE.Vector3(-10,30,14).normalize();
const verticaleAcqua=Math.sqrt(1-(direzioneSole.x**2+direzioneSole.z**2)/1.33**2);
const derivaX=-direzioneSole.x/(1.33*verticaleAcqua), derivaZ=-direzioneSole.z/(1.33*verticaleAcqua);
const giuntiOmbra=[
  ['tronco','collo','bacino','chest','pelvis'],
  ['gomiti','avamD','avamS','uaR','uaL'], ['mani','manoD','manoS','haR','haL'],
  ['ginocchia','gambaD','gambaS','thR','thL'], ['piedi','piedeD','piedeS','snR','snL'],
];

// v2.97. Ale, 1/1: «ora ci sono troppe ombre. Quelle che compaiono subito sotto il corpo e poi quelle che ci sono nel fondo della piscina […]
// così essendo uguali non si capisce niente». L'ombra sul fondo resta, ma si distingue: forza = quanto è scura rispetto alla macchia del corpo
// (era 1), morbida = di quanti metri si allarga il suo bordo (era 0). Attraverso due metri d'acqua mossa un'ombra vera arriva così, larga e chiara.
const OMBRA_FONDO=Object.freeze({ forza:.4, morbida:.25 });
export function creaOmbreAcqua(scene,quotaFondo){
  const geo=new THREE.PlaneGeometry(2,2); geo.rotateX(-Math.PI/2);
  const capacita=48;      // 24 ombre sul fondo + 24 macchie del corpo sott'acqua (v2.96)
  const punti=giuntiOmbra.map(([nome])=>{
    const a=new THREE.InstancedBufferAttribute(new Float32Array(4*capacita),4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(nome,a);return a;
  });
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 tronco,gomiti,mani,ginocchia,piedi;
      varying vec4 vCorpo,vGomiti,vMani,vGinocchia,vPiedi; varying vec2 vP; varying float vForza,vMorbida;
      void main(){
        vForza=instanceMatrix[1][1]; vMorbida=instanceMatrix[1][0];
        vCorpo=tronco; vGomiti=gomiti; vMani=mani; vGinocchia=ginocchia; vPiedi=piedi;
        vec4 p=instanceMatrix*vec4(position,1.0); vP=p.xz;
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader:`varying vec4 vCorpo,vGomiti,vMani,vGinocchia,vPiedi; varying vec2 vP; varying float vForza,vMorbida;
      float segmento(vec2 a,vec2 b,float r){
        vec2 d=b-a; float t=clamp(dot(vP-a,d)/max(dot(d,d),0.00001),0.0,1.0);
        return length(vP-a-d*t)-r;
      }
      void main(){
        float d=segmento(vCorpo.xy,vCorpo.zw,.18);
        d=min(d,segmento(vCorpo.xy,vGomiti.xy,.085)); d=min(d,segmento(vGomiti.xy,vMani.xy,.065));
        d=min(d,segmento(vCorpo.xy,vGomiti.zw,.085)); d=min(d,segmento(vGomiti.zw,vMani.zw,.065));
        d=min(d,segmento(vCorpo.zw,vGinocchia.xy,.105)); d=min(d,segmento(vGinocchia.xy,vPiedi.xy,.075));
        d=min(d,segmento(vCorpo.zw,vGinocchia.zw,.105)); d=min(d,segmento(vGinocchia.zw,vPiedi.zw,.075));
        float a=(1.0-smoothstep(-.13-vMorbida,.20+2.*vMorbida,d))*.32*vForza;
        gl_FragColor=vec4(.008,.060,.095,a);
        #include <colorspace_fragment>
      }`,
  });
  const ombre=new THREE.InstancedMesh(geo,mat,capacita);
  ombre.name='Ombre dei giocatori sul fondo';ombre.count=0;ombre.renderOrder=-2;ombre.frustumCulled=false;
  ombre.userData.ombraDallaPosa=true;
  ombre.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(ombre);
  const m=new THREE.Matrix4();
  function aggiungi(g){
    const R=g.mesh;
    if(!R?.g.visible||ombre.count===capacita)return;
    const ossa=R.corpo?.ossa;
    if(!ossa)R.g.updateWorldMatrix(true,true);
    const indice=ombre.count++;
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    for(let i=0;i<giuntiOmbra.length;i++){
      const coppia=giuntiOmbra[i],attributo=punti[i];
      for(let lato=0;lato<2;lato++){
        const nodo=ossa?ossa[coppia[1+lato]]:R[coppia[3+lato]];
        // Le matrici sono quelle appena aggiornate per il culling, anche in replay.
        const e=nodo.matrixWorld.elements,aria=Math.max(0,e[13]);
        const acqua=Math.max(0,Math.min(0,e[13])-quotaFondo);
        const x=e[12]+aria/3+acqua*derivaX,z=e[14]-aria*14/30+acqua*derivaZ;
        const j=indice*4+lato*2; attributo.array[j]=x;attributo.array[j+1]=z;
        minX=Math.min(minX,x); maxX=Math.max(maxX,x); minZ=Math.min(minZ,z); maxZ=Math.max(maxZ,z);
      }
    }
    // Rettangolo stretto attorno al corpo: lo shader sfuma solo i pixel necessari.
    m.makeScale((maxX-minX)/2+.39+2*OMBRA_FONDO.morbida,OMBRA_FONDO.forza,(maxZ-minZ)/2+.39+2*OMBRA_FONDO.morbida);
    m.elements[4]=OMBRA_FONDO.morbida;
    m.setPosition((minX+maxX)/2,quotaFondo+.006,(minZ+maxZ)/2);ombre.setMatrixAt(indice,m);
  }
  // v2.96: la macchia morbida al posto del corpo sott'acqua (sottacqua.js, CORPO_IN_ACQUA). Ogni giuntura immersa si porta, lungo la linea
  // che va all'occhio, su un piano appena sotto il pelo: la macchia compare dove si vedrebbe la gamba, ma senza contorno. Sta nello stesso
  // oggetto delle ombre sul fondo: nessuna chiamata di disegno in più.
  const QUOTA=-.22, SOTTO=-.10;
  function macchia(g,occhio){
    const R=g.mesh,ossa=R?.corpo?.ossa;
    if(!R?.g.visible||!ossa||ombre.count===capacita)return;
    const indice=ombre.count++;
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    const porta=(x,y,z,attributo,j)=>{
      const yy=Math.min(y,SOTTO),t=(QUOTA-occhio.y)/(yy-occhio.y),px=occhio.x+(x-occhio.x)*t,pz=occhio.z+(z-occhio.z)*t;
      attributo.array[j]=px;attributo.array[j+1]=pz;
      minX=Math.min(minX,px); maxX=Math.max(maxX,px); minZ=Math.min(minZ,pz); maxZ=Math.max(maxZ,pz);
    };
    const c=ossa.collo.matrixWorld.elements,b=ossa.bacino.matrixWorld.elements;
    // del busto conta solo il tratto immerso: dal bacino fin dove il corpo esce dall'acqua
    const k=c[13]>SOTTO?Math.max(0,Math.min(1,(SOTTO-b[13])/Math.max(1e-4,c[13]-b[13]))):1;
    const tx=b[12]+(c[12]-b[12])*k,ty=b[13]+(c[13]-b[13])*k,tz=b[14]+(c[14]-b[14])*k,j=indice*4;
    porta(tx,ty,tz,punti[0],j); porta(b[12],b[13],b[14],punti[0],j+2);
    for(const i of [1,2])for(let lato=0;lato<2;lato++)porta(tx,ty,tz,punti[i],j+lato*2);      // le braccia non fanno macchia
    for(const i of [3,4])for(let lato=0;lato<2;lato++){const e=ossa[giuntiOmbra[i][1+lato]].matrixWorld.elements;porta(e[12],e[13],e[14],punti[i],j+lato*2);}
    m.makeScale((maxX-minX)/2+.39,ombraCorpi.value.w/.32,(maxZ-minZ)/2+.39);
    m.setPosition((minX+maxX)/2,QUOTA,(minZ+maxZ)/2);ombre.setMatrixAt(indice,m);
  }
  return (giocatori,comparse,camera)=>{
    ombre.count=0;
    for(const g of giocatori)aggiungi(g);
    if(comparse)for(const g of comparse)aggiungi(g);
    if(camera&&ombraCorpi.value.w>0&&camera.position.y>.3){
      for(const g of giocatori)macchia(g,camera.position);
      if(comparse)for(const g of comparse)macchia(g,camera.position);
    }
    for(const a of punti)a.needsUpdate=true;
    ombre.instanceMatrix.needsUpdate=true;
  };
}
