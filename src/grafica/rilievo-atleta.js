import { Uint8BufferAttribute } from 'three';

// Quanto la superficie vicina si chiude sopra ciascun vertice nella posa del
// modello. Lo calcoliamo una volta sul GLB, per tutti gli atleti e le riprese.
export function cavitaAtleta(geometria) {
  const { position, normal } = geometria.attributes;
  const indice = geometria.index.array;
  const somma = new Float32Array(position.count), peso = new Float32Array(position.count);
  for (let i = 0; i < indice.length; i += 3) {
    const a = indice[i], b = indice[i + 1], c = indice[i + 2];
    const x = (position.getX(a) + position.getX(b) + position.getX(c)) / 3;
    const y = (position.getY(a) + position.getY(b) + position.getY(c)) / 3;
    const z = (position.getZ(a) + position.getZ(b) + position.getZ(c)) / 3;
    for (let j = i; j < i + 3; j++) {
      const v = indice[j], dx = x - position.getX(v), dy = y - position.getY(v), dz = z - position.getZ(v);
      somma[v] += dx * normal.getX(v) + dy * normal.getY(v) + dz * normal.getZ(v);
      peso[v] += Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
  }
  const dati = new Uint8Array(position.count);
  for (let i = 0; i < dati.length; i++) {
    const curvatura = somma[i] / (peso[i] || 1);
    dati[i] = Math.round(255 * Math.max(0, Math.min(1, (curvatura - .012) * 4.5)));
  }
  return new Uint8BufferAttribute(dati, 1, true);
}

// Il pigmento blu e i fregi bianchi dello slip sono disegnati sull’atlante
// del corpo. La pelle originale del bacino è calda anche per i giocatori ai
// quali il gioco applica una carnagione diversa. La transizione usa il texel
// filtrato e la sua impronta sullo schermo per seguire vita e sgambatura.
export const orloCostume = `
  float coperturaCostume(vec3 originale, float quota) {
    float calore = (originale.r - originale.b) / max(originale.r, .025);
    float sfumatura = clamp(.5 * fwidth(calore), .10, .28);
    float bacino = step(.75, quota) * (1. - step(1.09, quota));
    return bacino * (1. - smoothstep(.44 - sfumatura, .44 + sfumatura, calore));
  }
`;

// Il tessuto blu è dipinto nell'atlante, compresi il bordo del viso e la
// cucitura attorno alle due conchiglie bianche. _zona è campionata ai soli
// vertici e non conserva il perimetro di questi inserti in primo piano.
export const bordoCalotta = `
  float tessutoCalotta(vec3 originale, float quota) {
    float blu = (originale.b - max(originale.r, originale.g)) / max(.018, originale.b);
    float filtro = clamp(.5 * fwidth(blu), .07, .27);
    float stoffa = smoothstep(.34-filtro, .34+filtro, blu);
    // Sopra la bordatura frontale (1,717 m) si trova il 7 dell'atlante
    // originale: lì anche l'inchiostro viene coperto dal colore di squadra.
    return max(stoffa, smoothstep(1.718, 1.730, quota)) * smoothstep(1.46, 1.485, quota);
  }
  vec2 superficiCalotta(vec3 originale, vec3 p) {
    float stoffa = tessutoCalotta(originale, p.y);
    vec2 lato = (p.zy - vec2(-.050,1.622)) / vec2(.071,.067);
    float sede = (1.-smoothstep(1.05,1.35,dot(lato,lato))) * smoothstep(.074,.096,abs(p.x+.004));
    float calore = (originale.r-originale.b) / max(.025,originale.r);
    float guscio = sede * (1.-stoffa) * (1.-smoothstep(.17,.48,calore));
    return vec2(stoffa,guscio);
  }
`;

// L'atlante contiene già sopracciglia, iridi, volumi e toni individuali.
// Conserviamo la luce dipinta, recuperando il mezzotono sotto zigomi e muscoli.
export const superficiePelle = `
  vec3 pelleAtleta(vec3 colore, float cavita) {
    float luce = dot(colore,vec3(.2126,.7152,.0722));
    float mezzotono = smoothstep(.055,.64,luce);
    return colore * mix(.83,1.05,mezzotono) * (1.-.20*cavita);
  }
  // Centro e diametro dell'iride misurati sul volto del GLB. L'atlante
  // conserva la sclera e le palpebre, anche quando si stringono per il tiro.
  vec2 coordinateIride(float distanza, float quota) {
    return vec2((distanza-.0388)/.0125,(quota-1.6468)/.0118);
  }
  vec3 irideAtleta(vec3 colore, vec2 p) {
    float r=dot(p,p);
    float vicino=1.-smoothstep(.35,1.05,max(fwidth(p.x),fwidth(p.y)));
    float pupilla=1.-smoothstep(.17,.30,r);
    float bordo=1.-smoothstep(.68,.97,r);
    vec3 iride=mix(vec3(.042,.029,.016),colore*.85,.35)*(.55+.55*bordo);
    iride=mix(iride,vec3(.005,.004,.003),pupilla);
    float disegno=(1.-smoothstep(.80,1.07,r))*(1.-smoothstep(.13,.41,dot(colore,vec3(.3,.5,.2))));
    return mix(colore,iride,disegno*vicino*.82);
  }
`;
