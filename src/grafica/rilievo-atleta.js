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
  vec3 pelleAtleta(vec3 atlante, vec3 tono, float cavita) {
    // Il volume dipinto segue la superficie anche sugli incarnati profondi.
    float luce = dot(atlante,vec3(.2126,.7152,.0722));
    float mezzotono = smoothstep(.055,.64,luce);
    return atlante * tono * mix(.83,1.05,mezzotono) * (1.-.20*cavita);
  }
  // Nelle pieghe dei pettorali, sugli obliqui e sulle spalle si accentua
  // l'anatomia già dipinta e modellata nel GLB. Zero conserva la pelle base.
  float zoneMuscoliAtleta(vec3 q) {
    float x=abs(q.x+.004);
    float addome=smoothstep(1.007,1.072,q.y)*(1.-smoothstep(1.242,1.267,q.y))
                 *(1.-smoothstep(.143,.188,x))*smoothstep(-.008,.052,q.z);
    float pettorale=smoothstep(1.213,1.271,q.y)*(1.-smoothstep(1.378,1.420,q.y))
                   *smoothstep(.005,.028,x)*(1.-smoothstep(.126,.172,x))*smoothstep(.008,.066,q.z);
    float ombelico=smoothstep(.008,.022,length(vec2(q.x+.004,(q.y-1.070)*1.12)));
    float spalla=smoothstep(.150,.210,x)*(1.-smoothstep(.375,.49,x))
                *smoothstep(1.270,1.339,q.y)*(1.-smoothstep(1.453,1.493,q.y));
    return max(max(addome*ombelico,pettorale),spalla);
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
    float pettorale=.452+.0034*(x/.15)*(x/.15)+1.265*(q.y-1.315)+1.641*(q.z-.085);
    float busto=mix(addome,pettorale,smoothstep(1.220,1.267,q.y));
    float media=clamp(mix(busto,deltoide,smoothstep(.15,.19,x)),.17,.64);
    float lum=dot(originale,vec3(.2126,.7152,.0722));
    float rapporto=clamp(media/max(lum,.012),.76,1.63);
    float quantita=definizione<0. ? -.83*definizione : -.35*definizione;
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
  vec3 sopraccigliaAtleta(vec3 colore, vec3 q, vec3 tono, float cavita, vec3 pigmento, vec2 tratti) {
    float x=q.x+.004;
    float lato=abs(x);
    if(q.y<1.651 || q.y>1.701 || lato>.085 || q.z<.025) return colore;
    vec2 uv=vec2((q.x+.094)/.18,.5*(q.y-1.651)/.050);
    vec4 fondo=texture2D(uAtlanteSopracciglia,uv);
    // L'alfa delimita soltanto i peli stampati sul modello da coprire.
    // I nuovi possono avere un arco diverso e crescere anche sulla pelle vicina.
    vec3 base=mix(colore,pelleAtleta(fondo.rgb,tono,cavita),fondo.a*step(.025,fondo.r));
    float t=(lato-.0105+.0014*tratti.x)/(.065+.003*tratti.x);
    float curva=sin(3.14159*clamp(t,0.,1.));
    float arcata=1.6667+.0042*t+.0063*curva
                +tratti.y*(.0040*curva*curva-.0023*(1.-t)-.0018*t);
    float v=.5+.5*(q.y-arcata)/(.0087+.0026*tratti.x);
    vec2 tramaUV=vec2(.5*clamp(t,.003,.997)+.5*step(0.,x),.5+.5*clamp(v,.006,.994));
    vec2 trama=texture2D(uAtlanteSopracciglia,tramaUV).rg;
    float peli=trama.r;
    // Alla distanza di ripresa conta la copertura dei ciuffi. Il pelo singolo
    // torna visibile da vicino, mantenendo rade l'attaccatura e la coda.
    float pixel=clamp(fwidth(v),.014,.23);
    float ciuffi=smoothstep(.035,.49,peli)*(1.-smoothstep(.26,.47,abs(v-.5)));
    float densita=peli+(.26+.32*smoothstep(.04,.20,pixel))*ciuffi*(1.-peli);
    float bordo=smoothstep(-.015,.035,t)*(1.-smoothstep(.93,1.,t))*
                smoothstep(-pixel,pixel,v)*(1.-smoothstep(1.-pixel,1.+pixel,v));
    bordo*=smoothstep(1.655,1.659,q.y)*(1.-smoothstep(1.691,1.695,q.y))*smoothstep(.025,.036,q.z);
    // Tra due fasci di peli chiari traspare la pelle. Le radici più spesse
    // restano ombreggiate anche quando la luce del palazzetto è frontale.
    float radici=smoothstep(.07,.75,trama.g);
    float dettaglio=1.-smoothstep(.06,.22,pixel);
    densita*=1.-.33*dettaglio*(1.-radici);
    vec3 fibra=pigmento*mix(vec3(1.08,1.05,1.),vec3(.47,.40,.34),radici);
    return mix(base,fibra,clamp(densita*(1.02+.11*tratti.x)*bordo,0.,1.));
  }
  uniform sampler2D uAtlanteBarba;
  vec3 peliCorpoAtleta(vec3 colore, vec3 capelli, float codice, vec3 q, float pelle) {
    if(codice<8. || q.y<.10 || q.y>1.49 || pelle<.005) return colore;
    float tipo=floor(codice/8.), variazione=mod(codice,8.)/7.;
    float x=q.x+.004, lato=abs(x), zona=0.;
    vec2 metri;
    if(q.y>.96 && lato<.20 && tipo<3.5){
      // I due pettorali convergono sullo sterno. Sotto il torace il pelo
      // segue una striscia di larghezza variabile fino al bordo dello slip.
      float fianco=smoothstep(.018,.155,lato);
      float irregolare=.006*sin(45.*x+3.1*variazione);
      float basso=1.190+.066*fianco+irregolare;
      float alto=1.375+.060*(1.-smoothstep(.014,.115,lato))+.017*fianco+irregolare;
      float petto=smoothstep(basso,basso+.050,q.y)*(1.-smoothstep(alto-.050,alto,q.y))
                  *(1.-smoothstep(.082,.172,lato));
      float vita=.017+.014*smoothstep(1.095,1.235,q.y)+.007*(1.-smoothstep(1.015,1.092,q.y));
      float linea=abs(x+.004*sin((q.y-1.1)*35.+3.*variazione));
      float addome=smoothstep(.965,1.010,q.y)*(1.-smoothstep(vita*.35,vita+.016,linea));
      zona=max(petto,(tipo>1.5 ? .80 : 0.)*addome*(1.-smoothstep(1.205,1.305,q.y)));
      zona*=smoothstep(.002,.066,q.z)*(.84+.16*cos(x*54.+(q.y-1.30)*30.+2.*variazione));
      float ventaglio=x/(.043+lato);
      metri=vec2(x-.53*ventaglio*(q.y-1.304)*smoothstep(1.15,1.27,q.y),q.y+.021*fianco);
    }else if(tipo>2.5 && lato>.485 && lato<.720 && q.y>1.28){
      // Attorno all'avambraccio le fibre vanno dal gomito verso il polso.
      // Sopra il polso e sul palmo la sagoma si spegne completamente.
      float intorno=atan(q.y-1.373,q.z+.060);
      zona=.77*smoothstep(.485,.545,lato)*(1.-smoothstep(.651,.715,lato));
      zona*=.59+.41*smoothstep(-.045,.040,q.y-1.373);
      metri=vec2(.036*intorno+.018*sign(x),-lato);
    }else if(tipo>2.5 && q.y<.86 && lato<.245){
      // La cute della coscia e quella dello stinco curvano attorno al loro
      // asse. La rotula è più rada e la caviglia sfuma prima del piede.
      float asse=.151-.042*smoothstep(.29,.83,q.y);
      float intorno=atan(lato-asse,q.z+.066);
      float coscia=smoothstep(.47,.55,q.y)*(1.-smoothstep(.72,.86,q.y));
      float gamba=smoothstep(.106,.190,q.y)*(1.-smoothstep(.405,.495,q.y));
      zona=(.81*gamba+.57*coscia)*(.72+.28*smoothstep(-.075,.012,q.z));
      metri=vec2((.047+.017*coscia)*intorno+.02*sign(x),q.y);
    }else return colore;
    if(zona<.002) return colore;
    vec2 uv=metri/vec2(.130,.065)+vec2(1.67,.83)*variazione;
    // La peluria occupa l'alfa dell'atlante già usato per il volto. I
    // gradienti prima del modulo mantengono continui i mipmap fra le tessere.
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    vec2 texel=vec2(1./384.,1./192.);
    float alfa=textureGrad(uAtlanteBarba,.5*texel+fract(uv)*(1.-texel),dx,dy).a;
    float fibre=alfa>.44 ? clamp((1.-alfa)*(255./135.),0.,1.) : 0.;
    float lontano=smoothstep(.18,.86,max(length(dx),length(dy)));
    float densita=fibre*zona*pelle*mix(.83,1.22,variazione)*(1.-.75*lontano);
    vec3 pigmento=.48*capelli+.055*colore;
    return mix(colore,pigmento,clamp(densita,0.,.94));
  }
  vec4 barbaAtleta(vec3 colore, vec3 capelli, float stile, vec3 q, float pelle) {
    if(stile<.5 || q.y<1.480 || q.y>1.622 || q.z<-.020) return vec4(colore,0.);
    // Sviluppo cilindrico attorno alla mandibola. Le fibre seguono il mento
    // anche di profilo, con la stessa posa di riposo delle espressioni.
    float x=.131*atan(q.x+.004,q.z+.045);
    vec2 uv=vec2(.5+x/.320,(q.y-1.480)/.142);
    vec3 trame=texture2D(uAtlanteBarba,uv).rgb;
    float copertura=stile<1.5 ? trame.r : (stile<2.5 ? trame.g : trame.b);
    float lato=abs(x);
    if(stile>3.5){
      // Baffo sopra la bocca e pizzetto attorno al mento. Lo sviluppo della
      // trama lascia liberi il filtro, le labbra e le due narici.
      float baffi=smoothstep(1.553,1.559,q.y)*(1.-smoothstep(.039,.045,lato));
      float mento=.014+.016*smoothstep(1.495,1.520,q.y)+.006*smoothstep(1.535,1.559,q.y);
      float pizzetto=1.-smoothstep(mento-.010,mento+.006,lato);
      copertura*=stile<4.5 ? baffi : max(baffi,pizzetto);
    }
    // I peli lunghi e i mipmap potrebbero oltrepassare il bordo del
    // vermiglio. Si conserva l'apertura reale anche quando cambia espressione.
    float orloLabbro=1.561-.003*smoothstep(.021,.041,lato);
    float labbra=(1.-smoothstep(.028,.044,lato))*smoothstep(1.548,1.552,q.y)
                *(1.-smoothstep(orloLabbro,orloLabbro+.0015,q.y));
    copertura*=pelle*smoothstep(-.018,.002,q.z)*(1.-labbra);
    vec3 fibra=capelli*vec3(.46,.43,.42)*mix(1.15,.84,copertura);
    return vec4(mix(colore,fibra,copertura),copertura);
  }
  // L'ellisse segue il disco scuro fotografato sul GLB, nella posa di riposo.
  // La porzione sopra l'apertura appartiene alla palpebra. Il morph del
  // battito trasporta questa maschera con gli stessi vertici del volto.
  vec2 coordinateIride(float distanza, float quota) {
    return vec2((distanza-.0388)/.0125,(quota-1.6468)/.0118);
  }
  vec4 irideAtleta(vec3 colore, vec2 p, vec3 pigmento) {
    float r=length(p);
    float impronta=max(fwidth(p.x),fwidth(p.y));
    if(r>=1.08) return vec4(colore,0.);
    float bordoAA=clamp(.42*impronta,.035,.15);
    float disco=1.-smoothstep(1.-bordoAA,min(1.08,1.+bordoAA),r);
    float palpebra=.85-.31*p.x*p.x+.045*p.x;
    disco*=1.-smoothstep(palpebra-bordoAA,palpebra+bordoAA,p.y);
    // Ai due angoli dell'occhio può affiorare il bianco dell'atlante.
    float bianco=smoothstep(.22,.50,dot(colore,vec3(.21,.72,.07)));
    disco*=1.-bianco*smoothstep(.68,.94,r);

    // L'anello più caldo attorno alla pupilla e il limbus più scuro danno
    // profondità anche a un occhio chiaro. La palpebra ombreggia la parte alta.
    float collaretto=1.-smoothstep(.47,.71,r);
    vec3 stroma=pigmento*mix(vec3(1.),vec3(1.21,.95,.73),collaretto);
    stroma*=mix(1.,.51,smoothstep(.75,.99,r))*mix(1.04,.73,smoothstep(-.15,.88,p.y));
    float dettaglio=1.-smoothstep(.045,.15,impronta);
    if(dettaglio>0.){
      float a=atan(p.y,p.x+.00001);
      float fibre=.09*sin(29.*a+4.*r+1.5*sin(7.*a))+.055*sin(47.*a-5.*r+sin(11.*a));
      stroma*=1.+dettaglio*fibre;
    }
    // Quando l'iride occupa pochi pixel si integra la pupilla con il suo
    // anello: una singola campionatura nera non deve spegnere l'intero occhio.
    float lontano=smoothstep(.45,1.35,impronta);
    float pupilla=(1.-smoothstep(.355,.43,r))*(1.-.77*lontano);
    vec3 disegno=mix(stroma,vec3(.004,.0035,.003),pupilla);
    return vec4(mix(colore,disegno,disco),disco);
  }
`;
