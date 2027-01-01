// Come si vede ciò che sta sott'acqua. L'acqua (scena.js) è un velo leggero sulla superficie: non sa cosa c'è sotto, quindi
// da sola darebbe lo stesso colore a una mano appena immersa e al fondo della vasca. Qui ogni materiale che entra in acqua
// (corpi, palla, fondo, pareti, porte, corde) si colora da sé secondo la PROFONDITÀ del punto disegnato:
//  - appena sotto la superficie il colore resta quasi quello vero (volti, costumi e calottine si riconoscono);
//  - più si scende, più il colore si attenua verso il blu dell'acqua (le gambe stanno chiaramente "dentro");
//  - il passaggio fuori/dentro è una fascia morbida che ondeggia, con una linea chiara di acqua bagnata sul corpo;
//  - sui corpi i punti sott'acqua ondeggiano di poco, come visti attraverso l'acqua mossa.
// Tutto avviene nel disegno di ciascun oggetto: nessun passaggio di disegno in più.
import { otticaVasca, UV_OTTICA } from './ottica-vasca.js';
import { SENZA } from '../misura.js';
export const tempoAcqua={ value:0 };
// v2.96. Ale, 1/1, con quattro immagini di una partita vera: «l'obiettivo è di diventare più realistici», poi «devi sfumare ancora le gambe
// facendole diventare un'ombra, non devono essere così delineate». In una ripresa vera sott'acqua non si vede un corpo: una macchia senza
// contorno. assorbe: quante volte più in fretta il colore del corpo diventa quello dell'acqua; sparisce: profondità (m) a cui il corpo non
// si disegna più, sfumando a puntini da «da» volte quella profondità; macchia: forza della macchia morbida che resta al suo posto
// (illuminazione.js). Le ossa e le pose non c'entrano: le gambe si muovono come prima, cambia solo il disegno. ?senza=ombra (misura.js)
// rimette l'acqua di prima, per confrontare sul telefono. Il film prima della gara ha la sua acqua (ASSORBIMENTO_RIPRESA) e non cambia.
// v2.97. Ale, 1/1, vista la v2.96 sul telefono (il corpo spariva a 35 cm): «aver tolto le gambe non è il massimo. Sembrano mezzi busti che
// nuotano». Le gambe tornano a vedersi, ma come un'ombra: azzurre e più scure dell'acqua, mai del colore della pelle, e si dissolvono solo fra
// 45 cm e 1,1 m (i piedi di chi sta in verticale). La macchia morbida resta, più leggera, a togliere il contorno.
export const CORPO_IN_ACQUA=Object.freeze({ assorbe:12, sparisce:1.1, da:.4, macchia:.18 });
export const ombraCorpi={ value:SENZA.ombra ? {x:0,y:0,z:0,w:0} : {x:CORPO_IN_ACQUA.assorbe,y:CORPO_IN_ACQUA.da,z:CORPO_IN_ACQUA.sparisce,w:CORPO_IN_ACQUA.macchia} };

// Le due onde lunghe descrivono sia il pelo sul modello sia la superficie visibile.
export const ONDE_VASCA=`
vec2 fasiVasca(vec2 p,float t){
  return vec2(dot(p,vec2(2.1,1.3))-1.7*t, dot(p,vec2(3.7,-2.5))+2.1*t);
}
float quotaVasca(vec2 p,float t){ return dot(sin(fasiVasca(p,t)),vec2(0.009,0.006)); }
`;
// Altezza della stessa superficie per il contatto visuale delle mani.
export function quotaSuperficie(x,z,t=tempoAcqua.value){
  return .009*Math.sin(2.1*x+1.3*z-1.7*t)+.006*Math.sin(3.7*x-2.5*z+2.1*t);
}
const COMUNE=`
uniform float uTempoAcqua;
varying vec3 vPosAcqua;
`;
const VERTICE=`
vec3 ondeggia(vec3 p, float forza){
  float d=clamp(-p.y-0.05,0.0,0.6)/0.6*forza;      // più è profondo più si sposta, fino a pochi centimetri
  p.x+=d*0.022*sin(p.z*4.1+uTempoAcqua*2.3+p.y*3.0);
  p.z+=d*0.022*sin(p.x*3.7-uTempoAcqua*2.0+p.y*2.0);
  return p;
}`;
const FRAMMENTO=`
${ONDE_VASCA}
${UV_OTTICA}
uniform sampler2D uOttica;
uniform vec4 uOmbraCorpi;
// v2.96: il corpo si dissolve scendendo, senza contorno; sotto resta la macchia morbida. Si chiama per primo nel disegno di ogni punto
// del corpo: quello che non si vede non paga il calcolo della luce. Con la camera sott'acqua il corpo si disegna intero.
void dissolviCorpo(vec3 p){
  if(uOmbraCorpi.z<=0.0||cameraPosition.y<0.0||p.y>0.0) return;
  float y=p.y-quotaVasca(p.xz,uTempoAcqua);
  float via=smoothstep(uOmbraCorpi.y*uOmbraCorpi.z,uOmbraCorpi.z,-y);
  if(via>0.0&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))<via) discard;
}
vec3 sottAcqua(vec3 luce, vec3 p, float bagnato, float intensitaCaustiche, float corpo){
  // Proiezione nella direzione del sole anche sulle pareti verticali.
  vec2 proiezione=p.xz-p.y*vec2(-0.33,0.47);
  vec2 pixelX=dFdx(proiezione)/periodoOttica, pixelY=dFdy(proiezione)/periodoOttica;
  // Sopra la cresta più alta (1,5 cm) e la fascia bagnata (3,5 cm),
  // il viso e le braccia non richiedono né onde né letture della tessera.
  if(p.y>0.05) return luce;
  float y=p.y-quotaVasca(p.xz,uTempoAcqua);
  if(y>0.035) return luce;
  float dentro=1.0-smoothstep(-0.035,0.018,y);
  vec3 vista=normalize(cameraPosition-p);
  // Cammino della luce in acqua secondo Snell (n=1,33). La pelle
  // appena immersa rimane leggibile, i rossi si attenuano prima del blu.
  float cammino=max(-y,0.0)*inversesqrt(0.44+0.56*vista.y*vista.y);
  #ifdef ASSORBIMENTO_RIPRESA
    cammino*=ASSORBIMENTO_RIPRESA;
  #else
    cammino*=1.0+corpo*uOmbraCorpi.x;      // v2.96: il colore del corpo diventa presto quello dell'acqua
  #endif
  vec3 trasmissione=exp(-cammino*vec3(1.12,0.58,0.32));
  vec3 diffusa=vec3(0.009,0.21,0.38);
  vec3 colore=mix(luce,mix(diffusa,luce,trasmissione),dentro);
  // Leggiamo quanta luce converge qui. Nei nodi si accendono chiazze larghe;
  // nelle zone divergenti resta visibile l'ombra d'acqua fra i filamenti.
  float flusso=textureGrad(uOttica,uvOttica(proiezione,uTempoAcqua),pixelX,pixelY).b;
  // Sulle piastrelle profonde e viste di sbieco il contrasto si disperde.
  // I riflessi più incisi restano vicino al pelo e nelle zone illuminate.
  float contrasto=(0.24+0.62*trasmissione.b)*(0.58+0.42*smoothstep(0.08,0.82,vista.y));
  float inviluppo=0.83+0.17*cos(dot(proiezione,vec2(0.65,-0.41))-0.29*uTempoAcqua);
  colore*=1.0+intensitaCaustiche*dentro*(flusso-0.35)*2.1*contrasto*inviluppo;
  float menisco=1.0-smoothstep(0.0,0.026,abs(y+0.005));
  colore+=vec3(0.33,0.52,0.65)*menisco*0.24*bagnato;
  return colore;
}`;

// mat.onBeforeCompile già usato (es. corpi ricolorati): si concatena
// opz.ondeggia = 1 per i corpi (molti punti), 0 per oggetti semplici; opz.bagnato = 1 dove serve la linea d'acqua sulla pelle;
// opz.luci = forza dei giochi di luce sul fondo (formula GLSL: di base si spengono scendendo)
export function sottAcqua(mat,opz={}){
  const prima=mat.onBeforeCompile, ond=(opz.ondeggia||0).toFixed(2), bag=(opz.bagnato||0).toFixed(2), corpo=opz.chiave==='corpo'?'1.0':'0.0', luci=opz.luci||'0.12*exp(-prof*1.6)';
  mat.onBeforeCompile=(sh,r)=>{
    if(prima) prima(sh,r);
    sh.uniforms.uTempoAcqua=tempoAcqua;
    sh.uniforms.uOttica=otticaVasca;
    sh.uniforms.uOmbraCorpi=ombraCorpi;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+COMUNE+VERTICE)
      .replace('#include <project_vertex>',`
        vec4 mvPosition=vec4(transformed,1.0);
        #ifdef USE_INSTANCING
          mvPosition=instanceMatrix*mvPosition;
        #endif
        vec4 pMondo=modelMatrix*mvPosition;
        pMondo.xyz=ondeggia(pMondo.xyz,${ond});
        vPosAcqua=pMondo.xyz;
        mvPosition=viewMatrix*pMondo;
        gl_Position=projectionMatrix*mvPosition;`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+COMUNE+FRAMMENTO)
      .replace('#include <opaque_fragment>',`{ float prof=max(0.0,-vPosAcqua.y); outgoingLight=sottAcqua(outgoingLight,vPosAcqua,${bag},${luci},${corpo}); }\n#include <opaque_fragment>`);
    if(opz.chiave==='corpo') sh.fragmentShader=sh.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n#ifndef ASSORBIMENTO_RIPRESA\n  dissolviCorpo(vPosAcqua);\n#endif');
  };
  mat.customProgramCacheKey=()=>'sottAcqua'+ond+bag+luci+(opz.chiave||'');
  return mat;
}
