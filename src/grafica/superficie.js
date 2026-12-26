// La stessa altezza delle onde e la stessa trasparenza in ogni profilo.
import * as THREE from 'three';
import { GH, GW, HL } from '../costanti.js';
import { ONDE_VASCA } from './sottacqua.js';
import { otticaVasca, UV_OTTICA } from './ottica-vasca.js';
import { qualitaVisiva, schermoTouch } from './qualita.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const dettaglioAcqua={fluida:0,bilanciata:1,alta:2};

export function creaSuperficie(larghezza, profondita, tempo){
  const geometria=new THREE.PlaneGeometry(larghezza,profondita,schermoTouch?32:100,schermoTouch?24:80);
  geometria.rotateX(-Math.PI/2);
  // Sui telefoni il riflesso resta nel materiale dell'acqua, anche in Alta.
  const matrice=new THREE.Matrix4(), inversa=new THREE.Matrix4();
  let specchio=null;
  if(!schermoTouch){
    specchio=new Reflector(new THREE.PlaneGeometry(larghezza,profondita),{
      textureWidth:384,textureHeight:192,multisample:0,clipBias:0.003,
    });
    specchio.rotation.x=-Math.PI/2; specchio.updateMatrixWorld();
    inversa.copy(specchio.matrixWorld).invert();
  }
  const materiale=new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{ uTempo:tempo, uCieloOrizzonte:{value:new THREE.Vector3(0.72,0.86,0.94)}, uCieloZenit:{value:new THREE.Vector3(0.18,0.42,0.68)}, uLuceSole:{value:new THREE.Vector3(1.0,0.94,0.79)}, uSemivasca:{value:new THREE.Vector2(larghezza/2,profondita/2)}, uRiflesso:{value:specchio?.getRenderTarget().texture??null}, uMatrice:{value:matrice}, uConRiflesso:{value:0},
      uCartaSala:{value:null}, uAsseSala:{value:0}, uPareteSala:{value:new THREE.Vector4()},
      uAltezzeSala:{value:new THREE.Vector3()}, uCartaNegativa:{value:new THREE.Vector4()}, uCartaPositiva:{value:new THREE.Vector4()},
      uOttica:otticaVasca, uDettaglio:{value:1} },
    vertexShader:`
      uniform float uTempo;
      uniform mat4 uMatrice;
      varying vec3 vMondo;
      varying vec4 vRiflesso;
      ${ONDE_VASCA}
      void main(){
        vec3 p=position;
        p.y=quotaVasca(p.xz,uTempo);
        vMondo=(modelMatrix*vec4(p,1.0)).xyz;
        vRiflesso=uMatrice*vec4(vMondo,1.0);
        gl_Position=projectionMatrix*viewMatrix*vec4(vMondo,1.0);
      }`,
    fragmentShader:`
      uniform float uTempo;
      uniform sampler2D uRiflesso;
      uniform sampler2D uOttica;
      uniform float uConRiflesso;
      uniform float uDettaglio;
      uniform vec2 uSemivasca;
      // v1.47: cielo riflesso e riflesso del sole (o delle lampade) dell'impianto; i valori iniziali sono quelli del mare.
      uniform vec3 uCieloOrizzonte, uCieloZenit, uLuceSole;
      varying vec3 vMondo;
      varying vec4 vRiflesso;
      ${ONDE_VASCA}
      ${UV_OTTICA}
      // Intersezione del raggio riflesso con i pali e la traversa. Le onde
      // deformano il telaio mentre la sfocatura ne disperde la luce in lontananza.
      float riflessoPorta(vec3 p,vec3 r){
        if(abs(r.x)<0.001) return 0.0;
        const float linea=${HL.toFixed(3)}, palo=${(GW+.04).toFixed(3)}, traversa=${(GH+.04).toFixed(3)};
        float lato=abs(p.x)>linea ? sign(p.x) : sign(r.x);
        float t=(lato*linea-p.x)/r.x;
        if(t<=0.0 || t>12.0) return 0.0;
        vec2 colpo=p.yz+t*r.yz;
        colpo.y=abs(colpo.y);
        vec2 suPalo=vec2(clamp(colpo.x,0.0,traversa),palo);
        vec2 suTraversa=vec2(traversa,min(colpo.y,palo));
        float distanza=min(length(colpo-suPalo),length(colpo-suTraversa));
        float sfocatura=0.035+0.035*t;
        return (1.0-smoothstep(0.0,0.04+sfocatura,distanza))*0.075/(0.04+sfocatura)
              *(1.0-smoothstep(8.0,12.0,t));
      }
      uniform sampler2D uCartaSala;
      uniform float uAsseSala;
      uniform vec4 uPareteSala, uCartaNegativa, uCartaPositiva;
      uniform vec3 uAltezzeSala;
      // Sul touch si rilegge l'atlante già in memoria. Asse 1: testate lungo x.
      // Asse 2: pareti lunghe a z costante. Nessuna seconda ripresa della scena.
      vec3 riflessoSala(vec3 ambiente, vec3 r){
        bool testate=uAsseSala<1.5;
        vec2 pos=testate?vMondo.xz:vMondo.zx;
        vec2 dir=testate?r.xz:r.zx;
        float lato=sign(dir.x);
        vec4 carta=lato<0.0?uCartaNegativa:uCartaPositiva;
        if(carta.z==0.0 || abs(dir.x)<0.015) return ambiente;
        float t=(lato*uPareteSala.x-pos.x)/dir.x;
        float vOrizz=(pos.y+t*dir.y-uPareteSala.y)/uPareteSala.z;
        float quota=vMondo.y+t*r.y;
        float cima=mix(uAltezzeSala.z,uAltezzeSala.y,abs(vOrizz));
        if(t<=0.0 || abs(vOrizz)>=1.0 || quota<=uAltezzeSala.x || quota>=cima) return ambiente;
        float u=0.5+0.5*vOrizz*(testate?lato:-lato);
        float v=(quota-uAltezzeSala.x)/(uAltezzeSala.z-uAltezzeSala.x);
        vec2 uv=carta.xy+vec2(fract(u*uPareteSala.w),v)*carta.zw;
        vec3 parete=texture2D(uCartaSala,uv).rgb;
        float margine=(1.0-smoothstep(0.96,1.0,abs(vOrizz)))
                    *smoothstep(0.0,0.28,min(cima-quota,quota-uAltezzeSala.x));
        return mix(ambiente,parete,0.86*margine);
      }
      void main(){
        vec2 p=vMondo.xz;
        vec2 fasi=fasiVasca(p,uTempo);
        vec2 lunghe=cos(fasi);
        // Il filtro mip stabilizza le faccette corte man mano che si allontanano.
        // Il secondo treno di onde incrocia il primo e ne rompe la periodicità.
        vec2 uv=uvOttica(p,uTempo);
        vec2 corte=texture2D(uOttica,uv).rg*2.0-1.0;
        vec2 pendenza=vec2(2.1,1.3)*lunghe.x*0.024+vec2(3.7,-2.5)*lunghe.y*0.016
                     +0.48*corte;
        if(uDettaglio>=1.0){
          vec2 traverso=texture2D(uOttica,vec2(-uv.y,uv.x)*1.71+vec2(0.19,0.035*uTempo)).rg*2.0-1.0;
          pendenza+=0.18*vec2(traverso.y,-traverso.x);
        }
        if(uDettaglio>=2.0){
          // Increspature fini. I mipmap ne attenuano il luccichio a distanza.
          vec2 fini=texture2D(uOttica,uv*3.4+vec2(0.021,-0.047)*uTempo).rg*2.0-1.0;
          pendenza+=0.12*fini;
        }
        vec3 V=normalize(cameraPosition-vMondo);
        // A filo d'acqua si vedono soprattutto le faccette rivolte alla camera:
        // quelle schermate dalle creste vicine concorrono solo alla riflessione media.
        pendenza*=0.48+0.52*smoothstep(0.05,0.42,V.y);
        vec3 N=normalize(vec3(-pendenza.x,1.0,-pendenza.y));
        vec3 R=reflect(-V,N);
        float cosVista=clamp(max(dot(N,V),0.62*V.y),0.0,1.0);
        float fresnel=0.023+0.977*pow(1.0-cosVista,5.0);
        // Il bordo visto di riflesso si trova dove il raggio raggiunge le
        // vere pareti della vasca. La fascia si spezza con le increspature.
        vec2 distanze=(uSemivasca-sign(R.xz)*p)/max(abs(R.xz),vec2(0.0001));
        float distanzaBordo=min(distanze.x,distanze.y);
        float altezzaBordo=vMondo.y+distanzaBordo*R.y;
        // Il riflesso remoto copre un intervallo di angoli, non una striscia di
        // larghezza fissa sulla parete. Un piccolo cambio di normale lontano
        // dal bordo non può far sparire tutto il cielo nello spazio di un pixel.
        float sfocatura=0.18+0.16*distanzaBordo;
        vec3 cielo=mix(uCieloOrizzonte,uCieloZenit,clamp(R.y,0.0,1.0));
        vec3 bordo=mix(vec3(0.16,0.36,0.44),vec3(0.55,0.70,0.74),smoothstep(0.20-sfocatura,0.20+sfocatura,altezzaBordo));
        vec3 ambiente=mix(bordo,cielo,smoothstep(0.64-sfocatura,0.64+sfocatura,altezzaBordo));
        if(uConRiflesso>0.5){
          vec2 uv=vRiflesso.xy/vRiflesso.w+pendenza*0.03;
          ambiente=mix(ambiente,texture2D(uRiflesso,clamp(uv,0.002,0.998)).rgb,0.82);
        }else{
          if(uDettaglio>=1.0 && uAsseSala>0.0){
            vec3 normaleMedia=normalize(vec3(-0.27*pendenza.x,1.0,-0.27*pendenza.y));
            ambiente=riflessoSala(ambiente,reflect(-V,normaleMedia));
          }
          if(uDettaglio>=2.0) ambiente=mix(ambiente,vec3(1.38,1.36,1.27),riflessoPorta(vMondo,R));
        }
        // La luce trasmessa arriva già dai corpi e dal fondo. Componiamo
        // il solo velo e la luce riflessa senza applicare Fresnel due volte.
        vec2 pareti=uSemivasca-abs(p);
        float interno=smoothstep(0.2,3.8,min(pareti.x,pareti.y));
        float velo=mix(0.13,0.18,interno);
        float alpha=velo+(1.0-velo)*fresnel;
        // La ceramica chiara rimanda luce verdeazzurra vicino al bordo.
        vec3 acqua=mix(vec3(0.02,0.37,0.43),vec3(0.009,0.21,0.42),interno);
        vec3 colore=mix(acqua,ambiente,fresnel/alpha);
        vec3 meta=normalize(V+normalize(vec3(-10.0,30.0,14.0)));
        float sole=pow(max(0.0,dot(N,meta)),105.0);
        colore+=uLuceSole*sole*(0.30+0.78*sole);
        gl_FragColor=vec4(colore,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const superficie=new THREE.Mesh(geometria,materiale);
  superficie.name='Superficie della vasca';
  superficie.renderOrder=-1;
  // Un riflesso a risoluzione contenuta. Non include gli indicatori sopra le teste.
  superficie.onBeforeRender=(renderer,scene,camera)=>{
    const livello=qualitaVisiva.livello;
    materiale.uniforms.uDettaglio.value=dettaglioAcqua[livello];
    materiale.uniforms.uConRiflesso.value=specchio && livello==='alta'?1:0;
    if(!specchio || livello!=='alta') return;
    const riflesso=specchio.getReflectionCamera(camera); riflesso.layers.set(0);
    superficie.visible=false;
    try {
      specchio.onBeforeRender(renderer,scene,camera);
      matrice.copy(specchio.material.uniforms.textureMatrix.value).multiply(inversa);
    } finally { superficie.visible=true; }
  };
  superficie.userData.dispose=()=>{specchio?.dispose();specchio?.geometry.dispose();};
  return superficie;
}

// piano e centro sono in metri. Le carte usano gli stessi rettangoli, in pixel
// dall'alto, che l'impianto assegna fisicamente alle pareti.
export function impostaParetiRiflesse(uniformi,mappa,parete){
  uniformi.uCartaSala.value=parete?mappa:null;
  uniformi.uAsseSala.value=parete?.asse||0;
  if(!parete)return;
  const {piano,centro,semilato,ripetizioni=1,base,gronda,colmo}=parete;
  uniformi.uPareteSala.value.set(piano,centro,semilato,ripetizioni);
  uniformi.uAltezzeSala.value.set(base,gronda,colmo);
  const {width,height}=mappa.image;
  for(const [uniforme,area] of [[uniformi.uCartaNegativa,parete.negativa],[uniformi.uCartaPositiva,parete.positiva]]){
    if(!area){uniforme.value.set(0,0,0,0);continue;}
    const [x,y,w,h]=area;
    uniforme.value.set((x+.5)/width,1-(y+h-.5)/height,(w-1)/width,(h-1)/height);
  }
}
