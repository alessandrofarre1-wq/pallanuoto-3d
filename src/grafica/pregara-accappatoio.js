import { BufferGeometry, SkinnedMesh, Vector4 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { atlanteCostumi } from './costumi.js';

let modelli, caricamento;
const materiali = new Map(), corpiVestiti = new WeakMap();
export function preparaAccappatoi() {
  caricamento ??= new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'modelli/accappatoio-pregara.glb').then(({scene}) => {
    modelli = ['lontana','media','vicina'].map(lod => scene.getObjectByName('veste_'+lod));
  }).catch(errore => {
    caricamento = null;
    console.warn('Accappatoi del prepartita', errore);
  });
  return caricamento;
}

export function indossaAccappatoio(p, fase) {
  if (fase === 'presentazione' || fase === 'cinque') return true;
  return fase === 'ingresso' && (p.i*3+p.team.idx)%5 < 3;
}

function materialeSquadra(squadra, modello) {
  const chiave = squadra.codice + '/' + modello.material.uuid;
  if (materiali.has(chiave)) return materiali.get(chiave);
  const tessuto = modello.material.clone();
  tessuto.color.set(squadra.short==='ITA' ? 0x1374bd : squadra.costume);
  const rettangolo = new Vector4().fromArray(squadra.profiloCostume.rettangolo);
  tessuto.onBeforeCompile = shader => {
    shader.uniforms.bandieraPregara = {value:atlanteCostumi};
    shader.uniforms.stemmaPregara = {value:rettangolo};
    shader.vertexShader = shader.vertexShader.replace('#include <common>',
      '#include <common>\n\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\nvarying vec2 vToppa;').replace('#include <uv_vertex>',
      '#include <uv_vertex>\nvToppa=(uv1-vec2(.105,1.31))/vec2(.105,.068)+.5;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
      '#include <common>\nuniform sampler2D bandieraPregara; uniform vec4 stemmaPregara; varying vec2 vToppa;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 filato=texture2D(map,vMapUv).rgb;
        if(all(greaterThanEqual(vToppa,vec2(0.))) && all(lessThanEqual(vToppa,vec2(1.))))
          diffuseColor.rgb=filato*texture2D(bandieraPregara,stemmaPregara.xy+vToppa*stemmaPregara.zw).rgb;
        else diffuseColor.rgb=mix(diffuseColor.rgb,filato,.045*smoothstep(.52,.92,filato.r));
      `);
  };
  materiali.set(chiave,tessuto);
  return tessuto;
}

function corpoSottoAccappatoio(geo) {
  if (corpiVestiti.has(geo)) return corpiVestiti.get(geo);
  // Conserviamo la pelle visibile al collo a V, ai polsi e sotto le falde.
  // Le facce interamente coperte dal filato non possono affiorare nelle pieghe.
  const pos = geo.getAttribute('position'), indici = geo.index.array, scoperti = [];
  function coperto(i) {
    const x=Math.abs(pos.getX(i)), y=pos.getY(i), z=pos.getZ(i);
    if (y>.55 && y<1.22 && x<.25) return true;
    if (y>1.17 && y<1.43 && x<.27 && (z<.03 || x>.12 || y<1.28)) return true;
    if (x>.123 && x<.151 && y>1.425 && y<1.480 && z<.015) return true;
    return y>1.23 && y<1.59 && x>.145 && x<.65;
  }
  for (let k=0;k<indici.length;k+=3) {
    const a=indici[k], b=indici[k+1], c=indici[k+2];
    if (!coperto(a) || !coperto(b) || !coperto(c)) scoperti.push(a,b,c);
  }
  const resa=new BufferGeometry();
  for (const [nome,a] of Object.entries(geo.attributes)) resa.setAttribute(nome,a);
  resa.morphAttributes=geo.morphAttributes; resa.morphTargetsRelative=geo.morphTargetsRelative;
  resa.setIndex(scoperti);
  corpiVestiti.set(geo,resa);
  return resa;
}

export function vestiFigurante(p, fase, distanza) {
  const rig=p.mesh;
  if (!rig.corpo) return;
  const indossa=modelli && indossaAccappatoio(p,fase);
  if (!indossa) {
    if (rig.veste?.mesh.visible) {
      rig.veste.mesh.visible=false;
      rig.veste.atleta.geometry=rig.veste.costume;
    }
    return;
  }
  const livello=distanza<4.4 ? 2 : distanza<9 ? 1 : 0;
  const modello=modelli[livello], materiale=materialeSquadra(p.team,modello);
  if (!rig.veste) {
    let atleta;
    rig.corpo.radice.traverse(o=>{ if(o.isSkinnedMesh) atleta=o; });
    const mesh=new SkinnedMesh(modello.geometry,materiale);
    mesh.name='Accappatoio di rappresentanza';
    mesh.position.copy(atleta.position); mesh.quaternion.copy(atleta.quaternion); mesh.scale.copy(atleta.scale);
    mesh.frustumCulled=false;
    mesh.bind(atleta.skeleton,atleta.bindMatrix);
    atleta.parent.add(mesh);
    rig.veste={mesh,atleta,costume:atleta.geometry,vestito:corpoSottoAccappatoio(atleta.geometry)};
  }
  const v=rig.veste;
  v.atleta.geometry=v.vestito;
  v.mesh.material=materiale; v.mesh.geometry=modello.geometry;
  v.mesh.visible=true;
}
