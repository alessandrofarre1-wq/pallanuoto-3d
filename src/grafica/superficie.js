// Onde geometriche basse, normali analitiche e Fresnel. Il riflesso della scena
// ha una piccola texture dedicata e viene escluso dalla qualità adattiva.
import * as THREE from 'three';
import { ONDE_VASCA } from './sottacqua.js';
import { otticaVasca, UV_OTTICA } from './ottica-vasca.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

export function creaSuperficie(larghezza, profondita, tempo){
  const telefono='ontouchstart' in window || navigator.maxTouchPoints>0;
  const geometria=new THREE.PlaneGeometry(larghezza,profondita,telefono?32:100,telefono?24:80);
  geometria.rotateX(-Math.PI/2);
  const specchio=new Reflector(new THREE.PlaneGeometry(larghezza,profondita),{
    textureWidth:384,textureHeight:192,multisample:0,clipBias:0.003,
  });
  specchio.rotation.x=-Math.PI/2; specchio.updateMatrixWorld();
  const inversa=specchio.matrixWorld.clone().invert(), matrice=new THREE.Matrix4();
  const materiale=new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{ uTempo:tempo, uSemivasca:{value:new THREE.Vector2(larghezza/2,profondita/2)}, uRiflesso:{value:specchio.getRenderTarget().texture}, uMatrice:{value:matrice}, uConRiflesso:{value:0}, uOttica:otticaVasca },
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
      uniform vec2 uSemivasca;
      varying vec3 vMondo;
      varying vec4 vRiflesso;
      ${ONDE_VASCA}
      ${UV_OTTICA}
      void main(){
        vec2 p=vMondo.xz;
        vec2 fasi=fasiVasca(p,uTempo);
        vec2 lunghe=cos(fasi);
        // Il filtro mip stabilizza le faccette corte man mano che si allontanano.
        // Il secondo treno di onde incrocia il primo e ne rompe la periodicità.
        vec2 uv=uvOttica(p,uTempo);
        vec2 corte=texture2D(uOttica,uv).rg*2.0-1.0;
        vec2 traverso=texture2D(uOttica,vec2(-uv.y,uv.x)*1.71+vec2(0.19,0.035*uTempo)).rg*2.0-1.0;
        vec2 pendenza=vec2(2.1,1.3)*lunghe.x*0.024+vec2(3.7,-2.5)*lunghe.y*0.016
                     +0.48*corte+0.18*vec2(traverso.y,-traverso.x);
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
        vec3 cielo=mix(vec3(0.72,0.86,0.94),vec3(0.18,0.42,0.68),clamp(R.y,0.0,1.0));
        vec3 bordo=mix(vec3(0.16,0.36,0.44),vec3(0.55,0.70,0.74),smoothstep(0.20-sfocatura,0.20+sfocatura,altezzaBordo));
        vec3 ambiente=mix(bordo,cielo,smoothstep(0.64-sfocatura,0.64+sfocatura,altezzaBordo));
        if(uConRiflesso>0.5){
          vec2 uv=vRiflesso.xy/vRiflesso.w+pendenza*0.03;
          ambiente=mix(ambiente,texture2D(uRiflesso,clamp(uv,0.002,0.998)).rgb,0.82);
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
        colore+=vec3(1.0,0.94,0.79)*sole*(0.30+0.78*sole);
        gl_FragColor=vec4(colore,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const superficie=new THREE.Mesh(geometria,materiale);
  superficie.renderOrder=-1;
  // Un riflesso a risoluzione contenuta. Non include gli indicatori sopra le teste.
  superficie.onBeforeRender=(renderer,scene,camera)=>{
    // Alta = DPR almeno 1,75. Su iPhone il massimo è 1,50: resta il
    // riflesso dell'ambiente, senza un secondo disegno di tutti i corpi.
    materiale.uniforms.uConRiflesso.value=renderer.getPixelRatio()>=1.75?1:0;
    if(!materiale.uniforms.uConRiflesso.value) return;
    const riflesso=specchio.getReflectionCamera(camera); riflesso.layers.set(0);
    superficie.visible=false;
    try {
      specchio.onBeforeRender(renderer,scene,camera);
      matrice.copy(specchio.material.uniforms.textureMatrix.value).multiply(inversa);
    } finally { superficie.visible=true; }
  };
  superficie.userData.riduciQualita=()=>{
    if(!materiale.uniforms.uConRiflesso.value) return false;
    materiale.uniforms.uConRiflesso.value=0;
    return true;
  };
  superficie.userData.dispose=()=>{specchio.dispose();specchio.geometry.dispose();};
  return superficie;
}
