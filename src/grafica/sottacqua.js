// Come si vede ciò che sta sott'acqua. L'acqua (scena.js) è un velo leggero sulla superficie: non sa cosa c'è sotto, quindi
// da sola darebbe lo stesso colore a una mano appena immersa e al fondo della vasca. Qui ogni materiale che entra in acqua
// (corpi, palla, fondo, pareti, porte, corde) si colora da sé secondo la PROFONDITÀ del punto disegnato:
//  - appena sotto la superficie il colore resta quasi quello vero (volti, costumi e calottine si riconoscono);
//  - più si scende, più il colore si attenua verso il blu dell'acqua (le gambe stanno chiaramente "dentro");
//  - il passaggio fuori/dentro è una fascia morbida che ondeggia, con una linea chiara di acqua bagnata sul corpo;
//  - sui corpi i punti sott'acqua ondeggiano di poco, come visti attraverso l'acqua mossa.
// Tutto avviene nel disegno di ciascun oggetto: nessun passaggio di disegno in più.
export const tempoAcqua={ value:0 };

// Le due onde lunghe descrivono sia il pelo sul modello sia la superficie visibile.
export const ONDE_VASCA=`
vec2 fasiVasca(vec2 p,float t){
  return vec2(dot(p,vec2(2.1,1.3))-1.7*t, dot(p,vec2(3.7,-2.5))+2.1*t);
}
float quotaVasca(vec2 p,float t){ return dot(sin(fasiVasca(p,t)),vec2(0.009,0.006)); }
`;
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
vec3 sottAcqua(vec3 luce, vec3 p, float bagnato, float intensitaCaustiche){
  // Proiezione nella direzione del sole anche sulle pareti verticali.
  vec2 proiezione=p.xz-p.y*vec2(-0.33,0.47);
  float impronta=length(fwidth(proiezione));
  float y=p.y-quotaVasca(p.xz,uTempoAcqua);
  if(y>0.035) return luce;
  float dentro=1.0-smoothstep(-0.035,0.018,y);
  vec3 vista=normalize(cameraPosition-p);
  // Cammino della luce in acqua secondo Snell (n=1,33). La pelle
  // appena immersa rimane leggibile, i rossi si attenuano prima del blu.
  float cammino=max(-y,0.0)*inversesqrt(0.44+0.56*vista.y*vista.y);
  vec3 trasmissione=exp(-cammino*vec3(1.05,0.53,0.36));
  vec3 diffusa=vec3(0.014,0.215,0.33);
  vec3 colore=mix(luce,mix(diffusa,luce,trasmissione),dentro);
  // Le pieghe proiettate si illuminano soprattutto dove si incontrano.
  // Si allargano e perdono contrasto quando occupano meno di un pixel.
  vec2 q=proiezione*3.1;
  q+=0.85*sin(q.yx*vec2(0.73,0.57)+uTempoAcqua*vec2(0.42,-0.36));
  vec2 pieghe=abs(sin(vec2(q.x+0.37*q.y,q.y-0.42*q.x)+0.75*sin(q.yx+uTempoAcqua*vec2(0.32,-0.29))));
  float margine=0.11+min(0.20,impronta);
  vec2 raggi=1.0-smoothstep(vec2(0.015),vec2(margine),pieghe);
  float caustica=(max(raggi.x,raggi.y)*0.55+raggi.x*raggi.y*0.75)*(1.0-smoothstep(0.10,0.35,impronta));
  colore*=1.0+intensitaCaustiche*dentro*caustica;
  float menisco=1.0-smoothstep(0.0,0.026,abs(y+0.005));
  colore+=vec3(0.33,0.52,0.65)*menisco*0.24*bagnato;
  return colore;
}`;

// mat.onBeforeCompile già usato (es. corpi ricolorati): si concatena
// opz.ondeggia = 1 per i corpi (molti punti), 0 per oggetti semplici; opz.bagnato = 1 dove serve la linea d'acqua sulla pelle;
// opz.luci = forza dei giochi di luce sul fondo (formula GLSL: di base si spengono scendendo)
export function sottAcqua(mat,opz={}){
  const prima=mat.onBeforeCompile, ond=(opz.ondeggia||0).toFixed(2), bag=(opz.bagnato||0).toFixed(2), luci=opz.luci||'0.12*exp(-prof*1.6)';
  mat.onBeforeCompile=(sh,r)=>{
    if(prima) prima(sh,r);
    sh.uniforms.uTempoAcqua=tempoAcqua;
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
      .replace('#include <opaque_fragment>',`{ float prof=max(0.0,-vPosAcqua.y); outgoingLight=sottAcqua(outgoingLight,vPosAcqua,${bag},${luci}); }\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>'sottAcqua'+ond+bag+luci+(opz.chiave||'');
  return mat;
}
