// Inchiostro solidale alla pelle: le coordinate sono quelle del modello prima della posa.
import { CanvasTexture } from 'three';
import { ZONE_TATUAGGIO } from '../aspetto.js';

const disegni = {
  onda: [
    'M9 49 Q21 50 32 31 Q42 13 59 20 Q47 21 47 30 Q48 39 61 39 Q55 42 48 40 Q52 47 62 45 Q56 54 45 50 Q36 45 37 37 Q31 52 16 53',
    'M12 58 Q26 59 35 50 M41 55 Q48 60 59 55 M25 40 Q27 32 34 27',
  ],
  bussola: [
    'M35 5 L39 29 L62 35 L40 40 L35 64 L29 40 L7 35 L29 29 Z M35 5 L35 35 L62 35 M35 64 L35 35 L7 35',
    'M23 15 A23 23 0 0 0 14 26 M45 14 A23 23 0 0 1 56 26 M56 45 A23 23 0 0 1 45 56 M25 56 A23 23 0 0 1 14 45 M18 18 L23 23 M48 48 L53 53 M52 18 L47 23 M23 47 L18 52',
  ],
  ancora: [
    'M35 7 A6 6 0 1 1 34.99 7 M35 19 L35 59 M22 26 L48 26 M9 40 Q15 56 30 55 L35 61 L40 55 Q55 56 61 40 M9 40 L11 49 M9 40 L18 43 M61 40 L59 49 M61 40 L52 43',
    'M42 20 Q48 27 33 33 Q19 39 34 44 Q44 47 38 51',
  ],
  fulmine: [
    'M38 5 L12 38 L32 38 L23 64 L57 27 L36 27 L46 5 Z',
    'M33 18 L21 33 M48 32 L34 48 M52 12 L59 8 M57 19 L64 17',
  ],
  montagna: [
    'M4 51 L24 24 L31 33 L41 13 L66 51 Z M17 33 L24 36 L27 30 M33 29 L39 31 L42 23 L48 31 L51 29',
    'M10 56 L56 56 M22 61 L47 61 M9 21 A6 6 0 1 1 20 17',
  ],
  fasce: [
    'M6 17 Q35 24 64 17 M6 23 Q35 30 64 23 M6 47 Q35 54 64 47 M6 53 Q35 60 64 53',
    'M7 29 L18 40 L29 32 L40 42 L51 31 L63 39 M7 35 L18 46 L29 38 L40 48 L51 37 L63 45',
  ],
};
const motivi = Object.keys(disegni);

export function codiceTatuaggio(aspetto) {
  let codice = 0;
  // Cinque cifre in base otto restano esatte in un float dello shader.
  for (const [i,sede] of ZONE_TATUAGGIO.entries()) {
    const motivo = aspetto?.tatuaggi?.[sede] ?? (aspetto?.posizioneTatuaggio === sede ? aspetto.tatuaggio : null);
    codice += (motivi.indexOf(motivo) + 1) * 8 ** i;
  }
  return codice;
}

export const atlanteTatuaggi = {value:null};
export function preparaTatuaggi() {
  if (atlanteTatuaggi.value) return;
  const lato = 128, tela = document.createElement('canvas');
  tela.width = lato * 4;
  tela.height = lato * 2;
  const ctx = tela.getContext('2d');
  for (const [i, tratti] of Object.values(disegni).entries()) {
    ctx.save();
    ctx.translate(i % 4 * lato + 7, Math.floor(i / 4) * lato + 7);
    ctx.scale((lato - 14) / 70, (lato - 14) / 70);
    ctx.strokeStyle = '#fff';
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const [j, tratto] of tratti.entries()) {
      ctx.lineWidth = j === 0 ? 3.2 : 1.65;
      ctx.stroke(new Path2D(tratto));
    }
    ctx.restore();
  }
  atlanteTatuaggi.value = new CanvasTexture(tela);
}

export const tatuaggioGLSL = `
uniform sampler2D uAtlanteTatuaggi;
vec3 inchiostroAtleta(vec3 colore, vec3 p, float pelle, float codice) {
  if(codice < .5 || pelle < .01) return colore;
  float x=p.x+.004, lato=sign(x), divisore;
  vec2 uv;
  if(abs(x)>.20){
    if(abs(x)>.44 || p.y<1.29 || p.y>1.49) return colore;
    divisore=x>0. ? 1. : 8.;
    float angolo=atan(p.z+.062,p.y-1.387);
    uv=vec2(.5+lato*(angolo+.98)/2.30,.5-(abs(x)-.317)/.179);
  }else if(p.z>.028){
    divisore=x>0. ? 64. : 512.;
    uv=vec2(.5+(x-lato*.089)/.150,.5+(p.y-1.332)/.138);
  }else{
    if(p.z>-.083) return colore;
    divisore=4096.;
    uv=vec2(.5-x/.22,.5+(p.y-1.34)/.180);
  }
  float motivo=mod(floor((codice+.5)/divisore),8.)-1.;
  if(motivo<0.) return colore;
  if(any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) return colore;
  vec2 cella=vec2(mod(motivo,4.),1.-floor(motivo/4.));
  float tratto=texture2D(uAtlanteTatuaggi,(cella+uv)/vec2(4.,2.)).a;
  // La trama e la luce della pelle attraversano il pigmento, anche sul bagnato.
  return mix(colore,colore*vec3(.11,.18,.19)+vec3(.006,.010,.010),.91*pelle*tratto);
}`;
