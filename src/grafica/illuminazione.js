import * as THREE from 'three';
import { RAPPORTO_SCALA_PRECEDENTE as scala } from '../scala-grafica.js';
// Luce riflessa dalla vasca all'aperto. Questa scatola viene disegnata soltanto
// durante la precalcolazione: in partita tutti i materiali riusano la stessa mappa.
function ambienteDellaVasca(renderer){
  const pmrem=new THREE.PMREMGenerator(renderer);
  const fondale=new THREE.Scene();
  const geo=new THREE.BoxGeometry(2,2,2);
  const cielo=new THREE.ShaderMaterial({
    side:THREE.BackSide,
    vertexShader:`varying vec3 direzione;
      void main(){
        direzione=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader:`varying vec3 direzione;
      void main(){
        vec3 d=normalize(direzione);
        // Il bordo chiaro si riflette radente, la vasca manda luce turchese dal basso.
        vec3 sotto=mix(vec3(0.055,0.27,0.32),vec3(0.81,0.84,0.78),smoothstep(-0.49,-0.05,d.y));
        vec3 sopra=mix(vec3(0.94,1.15,1.28),vec3(0.23,0.53,0.95),smoothstep(0.0,0.9,d.y));
        vec3 luce=mix(sotto,sopra,smoothstep(-0.035,0.035,d.y));
        // La tribuna lontana spezza la fascia del bordo. Il cielo si schiarisce
        // attorno al sole; il riflesso puntuale viene già dalla luce direzionale.
        float tribuna=smoothstep(0.28,0.85,-d.z)*(1.0-smoothstep(0.02,0.18,abs(d.y-0.045)));
        luce=mix(luce,vec3(0.16,0.24,0.31),tribuna*0.68);
        float alone=pow(max(0.0,dot(d,normalize(vec3(-10.0,30.0,14.0)))),16.0);
        gl_FragColor=vec4(luce+vec3(1.7,1.35,0.91)*alone,1.0);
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
}

export function creaOmbreAcqua(scene){
  const geo=new THREE.PlaneGeometry(2,2); geo.rotateX(-Math.PI/2);
  const mat=new THREE.ShaderMaterial({ transparent:true, depthWrite:false,
    vertexShader:`varying vec2 vUv; void main(){ vUv=uv; vec3 transformed=position;
      #include <project_vertex>
    }`,
    fragmentShader:`varying vec2 vUv; void main(){ float r=length(vUv*2.0-1.0);
      float a=(1.0-smoothstep(0.15,1.0,r))*0.23;
      gl_FragColor=vec4(0.005,0.075,0.10,a);
      #include <colorspace_fragment>
    }`,
  });
  const ombre=new THREE.InstancedMesh(geo,mat,24); ombre.frustumCulled=false;
  ombre.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(ombre);
  const m=new THREE.Matrix4(), q=new THREE.Quaternion(), p=new THREE.Vector3(), s=new THREE.Vector3(), su=new THREE.Vector3(0,1,0);
  return giocatori=>{
    ombre.count=Math.min(giocatori.length,24);
    for(let i=0;i<ombre.count;i++){
      const g=giocatori[i], visibile=g.mesh.g.visible, o=g.oriz||0;
      q.setFromAxisAngle(su,Math.atan2(-g.fz,g.fx));
      s.set(visibile?(0.45+0.65*o)*scala:0,1,visibile?0.38*scala:0);
      m.compose(p.set(g.x-0.15*scala*g.fx*o,-0.025,g.z-0.15*scala*g.fz*o),q,s);
      ombre.setMatrixAt(i,m);
    }
    ombre.instanceMatrix.needsUpdate=true;
  };
}
