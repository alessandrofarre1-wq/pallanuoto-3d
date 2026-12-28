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
  // Agli spacchi delle UV il gomito ha vertici coincidenti con la stessa
  // normale ma ventagli di triangoli separati. La cavità appartiene alla
  // pelle continua: calcolarla su un solo mezzo ventaglio disegna un bordo.
  const riposo=geometria.attributes._riposo || position, duplicati=new Map();
  for(let i=0;i<position.count;i++){
    const lato=Math.abs(riposo.getX(i)), quota=riposo.getY(i);
    if(lato<=.32||lato>=.65||quota<1.22||quota>1.49)continue;
    const chiave=[position.getX(i),position.getY(i),position.getZ(i),
      normal.getX(i),normal.getY(i),normal.getZ(i)].map(n=>Math.round(n*1e5)).join(',');
    const gruppo=duplicati.get(chiave);
    if(gruppo)gruppo.push(i);else duplicati.set(chiave,[i]);
  }
  for(const gruppo of duplicati.values()){
    if(gruppo.length<2)continue;
    let curvatura=0,lunghezza=0;
    for(const i of gruppo){curvatura+=somma[i];lunghezza+=peso[i];}
    for(const i of gruppo){somma[i]=curvatura;peso[i]=lunghezza;}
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
  // Nelle pieghe dei pettorali, sugli obliqui e sulle spalle si accentua
  // l'anatomia già dipinta e modellata nel GLB. Zero conserva la pelle base.
  float zoneMuscoliAtleta(vec3 q) {
    float x=abs(q.x+.004);
    float addome=smoothstep(1.007,1.072,q.y)*(1.-smoothstep(1.242,1.267,q.y))
                 *(1.-smoothstep(.143,.188,x))*smoothstep(-.008,.052,q.z);
    float ombelico=smoothstep(.008,.022,length(vec2(q.x+.004,(q.y-1.070)*1.12)));
    float spalla=smoothstep(.150,.210,x)*(1.-smoothstep(.375,.49,x))
                *smoothstep(1.270,1.339,q.y)*(1.-smoothstep(1.453,1.493,q.y));
    return max(addome*ombelico,spalla);
  }
  vec3 pigmentoMuscoliAtleta(vec3 originale,vec3 q,float definizione) {
    float zona=zoneMuscoliAtleta(q);
    if(zona<.001 || abs(definizione)<.005) return originale;
    // Luminanza diffusa misurata sul GLB in 200.000 punti, prima della
    // carnagione. Si conserva il gradiente di luce legato al volume. Il
    // contrasto dei solchi cambia allo stesso modo tra isole UV e LOD.
    float x=abs(q.x+.004);
    float addome=.3985+.0483*(x/.15)*(x/.15)-.121*(q.y-1.15)+.707*(q.z-.080);
    float deltoide=.3673+.084*(x-.255)+1.888*(q.y-1.38)-.087*(q.z+.050);
    float media=clamp(mix(addome,deltoide,smoothstep(.15,.19,x)),.17,.60);
    float lum=dot(originale,vec3(.2126,.7152,.0722));
    float rapporto=clamp(media/max(lum,.012),.76,1.63);
    float quantita=definizione<0. ? -.74*definizione : -.24*definizione;
    return originale*mix(1.,rapporto,zona*quantita);
  }
  float altezzaMuscoliAtleta(vec3 q,float cavita,float lumOriginale,float definizione) {
    float zona=smoothstep(1.006,1.075,q.y)*(1.-smoothstep(1.422,1.487,q.y))
              *(1.-smoothstep(.46,.61,abs(q.x)));
    return definizione*zona*(.0052*(sqrt(max(lumOriginale,0.))-.45)-.0018*cavita);
  }
  vec3 normaleDettaglioAtleta(vec3 normale,vec3 vista,float altezza) {
    vec3 dx=dFdx(vista),dy=dFdy(vista);
    vec3 tx=cross(dy,normale),ty=cross(normale,dx);
    float det=dot(dx,tx);
    vec3 grad=(dFdx(altezza)*tx+dFdy(altezza)*ty)*sign(det)/max(abs(det),1.e-8);
    return normalize(normale-grad/(1.+3.*length(grad)));
  }
  uniform sampler2D uAtlanteSopracciglia;
  float superficieArcata(vec3 q) {
    float x=abs(q.x+.004), t=clamp((x-.012)/.064,0.,1.);
    float centro=1.667+.004*t+.006*sin(3.14159*t);
    return smoothstep(.005,.015,x)*(1.-smoothstep(.070,.083,x))
         *smoothstep(.022,.044,q.z)*(1.-smoothstep(.006,.018,abs(q.y-centro)))
         *smoothstep(1.655,1.662,q.y);
  }
  // L'arcata stampata sul vecchio volto conserva pure l'ombra del suo bordo
  // nello spazio delle normali. La luce del pelo segue la fronte circostante.
  vec3 orientaNormaleAtleta(vec3 normale, vec3 q, vec3 vista, vec3 fronte, float peso) {
    vec3 sx=dFdx(q), sy=dFdy(q), vx=dFdx(vista), vy=dFdy(vista);
    if(peso<.001) return normale;
    vec3 sz=cross(sx,sy), vz=cross(vx,vy);
    sx*=inversesqrt(max(dot(sx,sx),1.e-18)); vx*=inversesqrt(max(dot(vx,vx),1.e-18));
    sz*=inversesqrt(max(dot(sz,sz),1.e-24)); vz*=inversesqrt(max(dot(vz,vz),1.e-24));
    vec3 luce=vx*dot(fronte,sx)+cross(vz,vx)*dot(fronte,cross(sz,sx))+vz*dot(fronte,sz);
    return normalize(mix(normale,luce,peso));
  }
  vec3 normaleSopracciglia(vec3 normale, vec3 q, vec3 vista, float peso) {
    vec3 fronte=normalize(vec3((q.x+.004)*11.,.09+clamp((q.y-1.672)*12.,-.15,.15),1.));
    return orientaNormaleAtleta(normale,q,vista,fronte,.82*peso);
  }
  vec3 normaleMuscoliAtleta(vec3 normale,vec3 q,vec3 vista,float definizione) {
    if(definizione>=0.) return normale;
    float x=q.x+.004,lato=abs(x);
    vec3 busto=vec3(.48*x,.006*(q.y-1.12),q.z+.016);
    vec3 deltoide=vec3(sign(x)*.016,q.y-1.391,q.z+.056);
    vec3 direzione=mix(busto,deltoide,smoothstep(.145,.195,lato));
    direzione*=inversesqrt(max(dot(direzione,direzione),1.e-10));
    return orientaNormaleAtleta(normale,q,vista,direzione,-.74*definizione*zoneMuscoliAtleta(q));
  }
  vec3 sopraccigliaAtleta(vec3 colore, vec3 q, vec3 tono, float cavita, vec3 capelli, vec2 tratti) {
    float x=q.x+.004;
    float lato=abs(x);
    if(q.y<1.651 || q.y>1.701 || lato>.085 || q.z<.025) return colore;
    vec2 uv=vec2((q.x+.094)/.18,.5*(q.y-1.651)/.050);
    vec4 fondo=texture2D(uAtlanteSopracciglia,uv);
    if(fondo.a<.001 || fondo.r<.025) return colore;
    float t=(lato-.012+.0018*tratti.x)/(.064+.0035*tratti.x);
    float curva=sin(3.14159*clamp(t,0.,1.));
    float arcata=1.6667+.0042*t+.0063*curva
                +tratti.y*(.0040*curva*curva-.0023*(1.-t)-.0018*t);
    float v=.5+.5*(q.y-arcata)/(.0068+.0025*tratti.x);
    vec2 tramaUV=vec2(.5*clamp(t,.003,.997)+.5*step(0.,x),.5+.5*clamp(v,.006,.994));
    float peli=texture2D(uAtlanteSopracciglia,tramaUV).r;
    float impronta=clamp(fwidth(t),.007,.06);
    peli*=smoothstep(-impronta,.01,t)*(1.-smoothstep(.97,1.+impronta,t))
         *smoothstep(-.04,.02,v)*(1.-smoothstep(.98,1.04,v));
    vec3 pelle=pelleAtleta(fondo.rgb*tono,cavita);
    vec3 pigmento=mix(pelle,capelli*.73,.94);
    vec3 arcataFinita=mix(pelle,pigmento,clamp(peli*(.93+.18*tratti.x),0.,1.));
    return mix(colore,arcataFinita,fondo.a);
  }
  vec3 barbaAtleta(vec3 colore, vec3 capelli, float barba, vec3 q, float pelle) {
    if (barba < .5) return colore;
    float lato=abs(q.x+.004);
    float guancia=smoothstep(.030,.060,lato);
    float alto=barba<1.5 ? mix(1.571,1.556,guancia) : mix(1.574,1.586,guancia);
    float zona=smoothstep(1.470,1.490,q.y)*(1.-smoothstep(alto-.005,alto,q.y))
              *smoothstep(-.004,.003,q.z)*(1.-smoothstep(.075,.090,lato));
    zona*=1.-(1.-smoothstep(.004,.007,abs(q.y-1.556)))*(1.-smoothstep(.036,.044,lato));
    zona*=1.-(1.-smoothstep(.018,.026,lato))*smoothstep(1.574,1.580,q.y);
    float densita=barba<1.5 ? .45 : (barba<2.5 ? .78 : .97);
    float forza=barba<1.5 ? .35 : (barba<2.5 ? .55 : .75);
    vec3 follicolo=q*1100.;
    float grana=fract(sin(dot(floor(follicolo),vec3(12.9898,78.233,37.719)))*43758.5453);
    vec3 impronta=fwidth(follicolo);
    float distanza=smoothstep(.50,1.50,max(impronta.x,max(impronta.y,impronta.z)));
    float pelo=mix(step(1.-densita,grana),densita,distanza);
    return mix(colore,capelli*.70,zona*pelle*pelo*forza);
  }
  // Centro e diametro dell'iride misurati sul volto del GLB. L'atlante
  // conserva la sclera e le palpebre, anche quando si stringono per il tiro.
  vec2 coordinateIride(float distanza, float quota) {
    return vec2((distanza-.0388)/.0125,(quota-1.6468)/.0118);
  }
  vec3 irideAtleta(vec3 colore, vec2 p, vec3 pigmento) {
    float r=dot(p,p);
    float vicino=1.-smoothstep(.35,1.05,max(fwidth(p.x),fwidth(p.y)));
    float pupilla=1.-smoothstep(.17,.30,r);
    float bordo=1.-smoothstep(.68,.97,r);
    vec3 iride=mix(pigmento,colore*.85,.22)*(.55+.55*bordo);
    iride=mix(iride,vec3(.005,.004,.003),pupilla);
    float disegno=(1.-smoothstep(.80,1.07,r))*(1.-smoothstep(.13,.41,dot(colore,vec3(.3,.5,.2))));
    return mix(colore,iride,disegno*vicino*.82);
  }
`;
