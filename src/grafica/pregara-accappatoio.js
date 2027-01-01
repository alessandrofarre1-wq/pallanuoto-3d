import { BufferGeometry, SkinnedMesh, Vector4 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { caricaAtletaPanchina, vestibilitaAccappatoio } from './divise-panchina.js';
import { geometriaAltaDefinizione } from './corpo-hd.js';
import { pelleShader } from './pelle-atleta.js';
import { formaAtletaGLSL, spalleSottoVeste } from './forma-atleta.js';
import { atlanteCostumi } from './costumi.js';

let modelli, caricamento;
const corpiVestiti = new WeakMap();
export function preparaAccappatoi() {
  caricamento ??= Promise.all([
    new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'modelli/accappatoio-pregara.glb'),
    caricaAtletaPanchina(),
  ]).then(([{scene}, panchina]) => {
    modelli = ['lontana','media','vicina'].map(lod => {
      const veste = scene.getObjectByName('veste_'+lod);
      // Il modello cammina sul rig del giocatore. Trama, rilievo e ruvidità
      // vengono dallo stesso materiale della riserva ripresa dopo il gol.
      const abito = panchina?.scene.getObjectByName(lod==='lontana'?'veste_lontana':'veste_vicina');
      if(abito) veste.material=abito.material;
      return veste;
    });
  }).catch(errore => {
    caricamento = null;
    throw errore;
  });
  return caricamento;
}

export function indossaAccappatoio(_p, fase) {
  return fase === 'ingresso' || fase === 'presentazione' || fase === 'cinque';
}

function materialeSquadra(p, modello) {
  const {team:squadra,mesh:rig}=p;
  const materiali=rig.veste.materiali;
  const pronto=materiali.get(modello.material);
  if(pronto){
    if(pronto.squadra!==squadra.profiloCostume){
      pronto.materiale.color.set(squadra.short==='ITA'?0x1374bd:squadra.costume);
      pronto.stemma.fromArray(squadra.profiloCostume.rettangolo);
      pronto.squadra=squadra.profiloCostume;
    }
    return pronto.materiale;
  }
  const tessuto = modello.material.clone();
  tessuto.color.set(squadra.short==='ITA' ? 0x1374bd : squadra.costume);
  const rettangolo = new Vector4().fromArray(squadra.profiloCostume.rettangolo);
  tessuto.onBeforeCompile = shader => {
    // Gli stessi uniform del corpo restano validi anche se il figurante viene
    // assegnato a un'altra persona. Tutti gli accappatoi condividono il programma.
    shader.uniforms.formaAtleta=rig.corpo.u.uFormaAtleta;
    shader.uniforms.gonfiaAtleta=rig.corpo.u.uGonfia;
    shader.uniforms.fisicoVeste=rig.corpo.u.uFisicoAtleta;
    shader.uniforms.bandieraPregara = {value:atlanteCostumi};
    shader.uniforms.stemmaPregara = {value:rettangolo};
    shader.vertexShader = shader.vertexShader.replace('#include <common>',
      '#include <common>\n'+formaAtletaGLSL+vestibilitaAccappatoio+'\nuniform vec4 formaAtleta; uniform vec3 fisicoVeste; uniform float gonfiaAtleta;\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\nvarying vec2 vToppa; varying float vToppaValida; varying float vGiroManica;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        // Il filato segue vita, torace e braccia. La definizione della pelle appartiene al corpo.
        transformed+=scartoFormaAtleta(position,vec4(0.,0.,0.,formaAtleta.w))
                    +scartoFisicoAtleta(position,vec3(fisicoVeste.xy,0.))
                    +scartoCosciaAtleta(position,fisicoVeste,true)+agioAccappatoio(position,gonfiaAtleta);
        // v2.63: con la testa più piccola la manica gonfia faceva un armadio. Dalla spalla al gomito la stoffa si stringe attorno al braccio.
        float manica=smoothstep(.11,.23,abs(position.x))*(1.-smoothstep(.42,.60,abs(position.x)))*smoothstep(1.15,1.25,position.y);
        transformed+=manica*vec3(-.02*sign(position.x),.24*(vec2(1.385,-.056)-position.yz));`)
      .replace('#include <uv_vertex>',
      '#include <uv_vertex>\nvToppa=(uv1-vec2(.105,1.31))/vec2(.105,.068)+.5; vToppaValida=step(1.0,uv1.y);\n float lato=abs(position.x); vGiroManica=smoothstep(.13,.21,lato)*(1.-smoothstep(.42,.52,lato))*smoothstep(1.15,1.32,position.y);');
    // v2.85: la stoffa segue le ossa come la pelle che copre (pelle-atleta.js), altrimenti il braccio uscirebbe dalla manica
    shader.vertexShader = pelleShader(shader.vertexShader, rig.corpo.pelle);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
      '#include <common>\nuniform sampler2D bandieraPregara; uniform vec4 stemmaPregara; varying vec2 vToppa; varying float vToppaValida; varying float vGiroManica;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        // Il capo Rodin ha una piega scura impressa nella posa originale.
        // Il deltoide mobile riceve l'ombra della sua superficie attuale.
        vec3 filato=sampledDiffuseColor.rgb;
        vec3 trama=mix(filato,vec3(0.73)+0.20*filato,vGiroManica);
        diffuseColor.rgb=diffuse*trama;
        if(vToppaValida>.999 && all(greaterThanEqual(vToppa,vec2(0.))) && all(lessThanEqual(vToppa,vec2(1.))))
          diffuseColor.rgb=filato*texture2D(bandieraPregara,stemmaPregara.xy+vToppa*stemmaPregara.zw).rgb;
        else diffuseColor.rgb=mix(diffuseColor.rgb,trama,.045*smoothstep(.52,.92,trama.r));
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.88,.85*vGiroManica);`)
      .replace('#include <normal_fragment_maps>',`vec3 normaleStoffa=normal;
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,normaleStoffa,0.94*vGiroManica));`);
  };
  materiali.set(modello.material,{materiale:tessuto,stemma:rettangolo,squadra:squadra.profiloCostume});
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
  resa.name=geo.name;resa.userData={...geo.userData};
  corpiVestiti.set(geo,resa);
  return resa;
}

function corpoDiScena(p, livello) {
  const {geometriaCompleta,geometriaLeggera}=p.mesh.corpo;
  if(livello===0) return geometriaLeggera;
  if(livello===1) return geometriaCompleta;
  return geometriaAltaDefinizione(geometriaCompleta) || geometriaCompleta;
}

function scegliCorpo(p, livello) {
  const geo=corpoDiScena(p,livello);
  return p.mesh.veste?.mesh.visible ? corpoSottoAccappatoio(geo) : geo;
}

// Ogni inquadratura parte con i corpi da campo lungo. La regia promuove i
// soggetti più leggibili dopo aver misurato la scena, prima di disegnare.
export function vestiFigurante(p, fase) {
  const rig=p.mesh;
  if (!rig.corpo) return;
  const atleta=rig.corpo.maglia;
  if (!modelli || !indossaAccappatoio(p,fase)) {
    if(rig.veste)rig.veste.mesh.visible=false;
  } else {
    if (!rig.veste) {
      const mesh=new SkinnedMesh(modelli[0].geometry,modelli[0].material);
      mesh.name='Accappatoio di rappresentanza';
      mesh.position.copy(atleta.position);mesh.quaternion.copy(atleta.quaternion);mesh.scale.copy(atleta.scale);
      mesh.frustumCulled=false;
      mesh.bind(atleta.skeleton,atleta.bindMatrix);
      atleta.parent.add(mesh);
      rig.veste={mesh,materiali:new Map()};
    }
    const mesh=rig.veste.mesh;
    mesh.visible=true;mesh.geometry=modelli[0].geometry;mesh.material=materialeSquadra(p,modelli[0]);
  }
  spalleSottoVeste(rig.corpo,!!rig.veste?.mesh.visible);
  atleta.geometry=scegliCorpo(p,0);
}

// v2.75: triangoli di un figurante a un certo dettaglio, con o senza accappatoio, senza cambiare ciò che è disegnato.
export function costoFigurante(p, fase, livello) {
  const vestito=!!modelli && indossaAccappatoio(p,fase), geo=corpoDiScena(p,livello);
  return ((vestito ? corpoSottoAccappatoio(geo) : geo).index.count+(vestito ? modelli[livello].geometry.index.count : 0))/3;
}

export function dettaglioInquadratura(p, livello, margine) {
  const rig=p.mesh, atleta=rig.corpo.maglia, abito=rig.veste?.mesh;
  const corpo=scegliCorpo(p,livello);
  const modello=abito?.visible ? modelli[livello] : null;
  const extra=(corpo.index.count-atleta.geometry.index.count+
    (modello ? modello.geometry.index.count-abito.geometry.index.count : 0))/3;
  if(extra>margine) return 0;
  atleta.geometry=corpo;
  if(modello){
    abito.geometry=modello.geometry;
    abito.material=materialeSquadra(p,modello);
  }
  return extra;
}
