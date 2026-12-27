// BEDUINA E SCIARPA (v0.99, Ale: «entrambi i movimenti sono totalmente scoordinati e innaturali. Il braccio, il polso e la mano si
// muovono in modo innaturale»). Solo disegno: le giunture del gioco (THROW in pose.js), p.ballW, i tempi del gesto e il punto di
// rilascio fisico restano quelli di prima. Qui si disegnano il percorso della mano e l’accompagnamento.
//
// Misura prima (strumento nello scratchpad, centroboa di spalle con il difensore dietro, gesto del computer con 0,16 s di carica):
// - avambraccio e palmo ruotavano di circa 120° in un solo fotogramma tre volte per gesto (all'avvio, a metà frusta e prima del
//   rilascio: 5000-7500 gradi al secondo), perché il palmo era chiesto in direzioni fisse, a volte parallele all'avambraccio;
// - beduina: la palla veniva tirata al petto e poi «schioccata» sopra la spalla; alla fine il braccio tornava davanti a 13 m/s;
// - sciarpa: mano e avambraccio passavano DENTRO la testa per circa 0,2 s (gomito chiuso a 48°, braccio piegato davanti al viso).
//
// Riferimenti (nel rapporto della versione): tesi del Politecnico di Torino sul tiro (beduina: «la afferra e si porta in avanti con il
// busto... rotazione esterna del busto e della spalla, portando il braccio indietro. La palla segue una traiettoria curvilinea»;
// sciarpa: «rotazione interna del busto e della spalla... braccio destro verso sinistra e facendo leva con il braccio sinistro...
// flessione del polso per indirizzare e lanciare la palla verso la porta») e la tabella delle fasi del tiro di schiena citata nella
// stessa tesi (palla davanti con la mano sopra; caricamento con rotazione interna e flessione laterale del busto, palla alzata di lato
// mentre il braccio si apre; accelerazione con rotazione esterna della spalla e traiettoria curva).
//
// Come funziona: una sola linea del tempo, dalla palla presa (0) al rilascio (1) e alla chiusura (fino a 2). Il gesto del computer
// e il tocco breve la percorrono in tutto il tempo che il gioco concede fino al rilascio (carica + frusta); con TIRO tenuto il braccio
// si ferma caricato (CARICA) e la frusta riparte da lì. Le pose chiave sono nel sistema del BUSTO (avanti, su, destra rispetto alla
// spalla del braccio che tira, unità del corpo), così il braccio segue la rotazione del busto invece di girare da solo; la beduina usa la posa di
// rilascio di THROW e la sciarpa ha un punto esterno alla spalla opposta. Il palmo nasce dalla rotazione naturale dell'avambraccio (palmoDaGomito) e
// corpo.js non lascia mai saltare l'avambraccio da un estremo all'altro (ROT_VEL).
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=k=>{ const u=clamp(k); return u*u*(3-2*u); };
// chiavi: u (0 presa, 1 rilascio, 1+c chiusura), mano (busto), giro del busto (rad, + = spalla del braccio che tira in avanti),
// gomito (verso cui si piega, busto), testa (giro della testa, rad: − verso destra), pron = rotazione dell'avambraccio (gradi:
// 0 palmo supinato, verso l'interno del gomito; −105 molto pronato; il braccio umano non va oltre), polso (rad, + = verso il palmo),
// avanti (busto in avanti, unità del corpo).
// Nella beduina mano e giro al rilascio vengono da THROW (R e tw1). Il palmo non si chiede più come direzione fissa (era la
// causa dei salti): nasce dalla posizione del gomito e dalla pronazione, quindi resta sempre dentro i movimenti possibili.
// Gomiti e pronazioni scelti con una ricerca a tavolino (palmo verso il moto della mano e verso la porta, gomito e braccio lontani
// dalla testa, gomito che non cambia lato di colpo): nella beduina il gomito alto davanti, con l'avambraccio che scende verso la
// palla di lato e poi sale indietro (palmo verso la porta); nella sciarpa il gomito resta aperto davanti al busto e il palmo che spinge la palla
// nel verso della spazzata. Le ultime chiavi tornano alla remata di base (la posa del braccio senza palla).
export const SCHIENA_VISTA=Object.freeze({
  carica:0.5,
  beduina:[
    { u:0,    mano:[0.40,-0.08,0.06], giro:0,     gomito:[-0.17,-0.51,0.85], pron:-105, polso:0.15,  avanti:0 },
    { u:0.22, mano:[0.40,-0.04,0.02], giro:0.25,  gomito:[-0.25,0.26,0.93],  pron:-105, polso:0,     avanti:0.03 },
    { u:0.5,  mano:[0.30,0.04,0.30],  giro:0.40,  gomito:[0.35,0.71,0.61],   pron:-105, polso:-0.25, avanti:0.05 },
    { u:0.72, mano:[0.12,0.22,0.46],  giro:-0.15, gomito:[0.35,0.71,0.61],   pron:-105, polso:-0.2,  avanti:0.02 },
    { u:0.87, mano:[0.04,0.36,0.46],  giro:-0.65, gomito:[-0.4,0.87,0.3],    pron:-105, polso:0.1,   avanti:-0.01 },
    { u:1,    mano:null,              giro:null,  gomito:[-0.68,0.71,0.18],  pron:-105, polso:0.55,  avanti:-0.03 },
    { u:1.3,  mano:[-0.08,0.38,0.42], giro:-1.10, gomito:[-0.5,0.6,0.6],     pron:-85,  polso:0.6,   avanti:-0.03 },
    { u:1.62, mano:[-0.04,0.05,0.48], giro:-0.70, gomito:[-0.5,0,0.87],      pron:-85,  polso:0.35,  avanti:-0.01 },
    { u:2,    mano:[0.16,-0.13,0.40], giro:0,     gomito:[0,-1,0.8],         pron:-105, polso:0.18,  avanti:0 },
  ],
  sciarpa:[
    { u:0,    mano:[0.40,-0.08,0.06], giro:0,     gomito:[-0.17,-0.51,0.85], pron:-105, polso:0.15,  avanti:0 },
    { u:0.22, mano:[0.40,-0.05,0.20], giro:-0.15, gomito:[-0.22,-0.5,0.84],  pron:-70,  polso:0,     avanti:0.02 },
    { u:0.5,  mano:[0.38,0.02,0.36],  giro:-0.40, gomito:[-0.22,-0.5,0.84],  pron:0,    polso:-0.25, avanti:0.03 },
    // La mano passa davanti al petto su un arco. Il gomito resta davanti alla
    // spalla mentre il busto gira, poi la palla esce oltre la spalla opposta.
    { u:0.72, mano:[0.49,0.10,0.21], giro:0.27, gomito:[0.32,-0.15,0.94], pron:-20,  polso:-0.18, avanti:0.02 },
    { u:0.87, mano:[0.51,0.18,0.06], giro:1.04, gomito:[0.40,0.16,0.90],  pron:-44,  polso:0,     avanti:0,     testa:-0.15 },
    { u:1,    mano:[0.51,0.19,0.00], giro:1.52, gomito:[0.38,0.18,0.91],  pron:-72,  polso:0.42,  avanti:-0.02, testa:-0.32 },
    { u:1.3,  mano:[0.45,0.08,0.04], giro:1.46, gomito:[0.28,0.06,0.96],  pron:-88,  polso:0.40,  avanti:-0.02, testa:-0.32 },
    { u:1.62, mano:[0.42,-0.07,0.16], giro:0.77, gomito:[0.18,-0.32,0.93], pron:-98,  polso:0.28,  avanti:0,     testa:-0.12 },
    { u:2,    mano:[0.32,-0.12,0.08], giro:0,    gomito:[0,-1,0.8],         pron:-105, polso:0.18,  avanti:0 },
  ],
  // GIRATA DI SCHIENA DA FUORI (v2.25, da una partita vera, ripresa dalla parte della porta). Il corpo lo gira il gioco (girata-tiro.js): qui il braccio
  // rispetto al busto. La palla va di lato bassa e poi il braccio resta teso di lato, appena sopra la spalla, mentre il corpo gli gira sotto; allo stacco
  // è davanti e in fuori, poi scende sull'acqua dalla sua parte. Gomito alto e palmo verso la porta, come nella presa dell'acqua a stile libero. «libero» = la mano dell'altro braccio (avanti, su, in fuori): si apre di scatto,
  // si piega accanto alla testa e torna sull'acqua a sostenere.
  girataTiro:[
    { u:0,    mano:[0.40,-0.08,0.10], giro:0,     gomito:[-0.2,0.7,0.7],    pron:-95,  polso:0.15,  avanti:0,     libero:[0.31,-0.14,0.14] },
    { u:0.2,  mano:[0.36,-0.07,0.28], giro:0.08,  gomito:[-0.3,0.8,0.5],    pron:-95,  polso:0.15,  avanti:0.02,  libero:[0.20,0.02,0.38], testa:-0.10 },
    { u:0.42, mano:[0.12,0.10,0.55],  giro:0.06,  gomito:[-0.5,0.7,0.1],    pron:-108, polso:0.05,  avanti:0.03,  libero:[0.14,0.26,0.34], testa:-0.35 },
    { u:0.62, mano:[0.28,0.18,0.47],  giro:-0.10, gomito:[-0.5,0.7,0.2],    pron:-118, polso:0,  avanti:0.02,  libero:[0.20,0.30,0.26], testa:-0.48 },
    { u:0.8,  mano:[0.49,0.19,0.24],  giro:-0.24, gomito:[-0.3,0.6,0.6],    pron:-122, polso:0,  avanti:0,     libero:[0.25,0.18,0.28], testa:-0.45 },
    { u:1,    mano:[0.54,0.15,0.17],  giro:-0.30, gomito:[-0.1,0.5,0.8],    pron:-122, polso:0.25,  avanti:0,     libero:[0.27,0.00,0.32], testa:-0.30 },
    { u:1.25, mano:[0.42,-0.02,0.04], giro:-0.18, gomito:[-0.1,0.3,0.9],    pron:-115, polso:0.40,  avanti:0.02,  libero:[0.28,-0.12,0.30], testa:-0.08 },
    { u:1.6,  mano:[0.30,-0.18,0.04], giro:-0.05, gomito:[-0.1,-0.35,0.9],  pron:-105, polso:0.25,  avanti:0.01,  libero:[0.30,-0.16,0.22] },
    { u:2,    mano:[0.32,-0.12,0.08], giro:0,     gomito:[0,-1,0.8],        pron:-105, polso:0.18,  avanti:0,     libero:[0.31,-0.16,0.16] },
  ],
});
// quanto il corpo esce dall'acqua nella girata (m): sale mentre si apre il braccio, resta su fino allo stacco, poi scende con il giro
export const GIRATA_VISTA=Object.freeze({ su:0.24, costume:0.7, sale:[0.12,0.5], scende:[1.1,1.75], fiato:[0.25,0.6], schizzo:0.3 });
export const quotaGirata=u=>ease((u-GIRATA_VISTA.sale[0])/(GIRATA_VISTA.sale[1]-GIRATA_VISTA.sale[0]))*(1-ease((u-GIRATA_VISTA.scende[0])/(GIRATA_VISTA.scende[1]-GIRATA_VISTA.scende[0])));
export const gestoSchiena=kind=>kind==='beduina'||kind==='sciarpa'||kind==='girataTiro';
// busto → giocatore (giro θ attorno alla verticale: la spalla destra va in (sin θ, cos θ)) e ritorno
const dalBusto=(v,th)=>{ const c=Math.cos(th), s=Math.sin(th); return [v[0]*c+v[2]*s, v[1], -v[0]*s+v[2]*c]; };
const alBusto=(v,th)=>{ const c=Math.cos(th), s=Math.sin(th); return [v[0]*c-v[2]*s, v[1], v[0]*s+v[2]*c]; };
const norma=v=>{ const l=Math.hypot(v[0],v[1],v[2])||1; return [v[0]/l,v[1]/l,v[2]/l]; };
// chiavi complete per un gesto (la posa di rilascio viene da THROW), una volta sola
const cache=new Map();
function chiavi(kind,th){
  const c=cache.get(kind); if(c&&c.th===th) return c.k;
  const k=SCHIENA_VISTA[kind].map(x=>({ ...x, gomito:norma(x.gomito), pron:x.pron*Math.PI/180, testa:x.testa||0,
    ...(x.mano===null?{ mano:alBusto(th.R,th.tw1), giro:th.tw1 }:{}) }));
  cache.set(kind,{th,k}); return k;
}
// interpolazione cubica di Hermite con tangenti alle differenze finite (C1, anche con chiavi non equidistanti)
function hermite(K,u,f){
  const n=K.length; if(u<=K[0].u) return K[0][f]; if(u>=K[n-1].u) return K[n-1][f];
  let i=0; while(i<n-2&&u>K[i+1].u) i++;
  const a=K[i], b=K[i+1], h=b.u-a.u, t=(u-a.u)/h, t2=t*t, t3=t2*t;
  const tan=j=>{ const p=K[Math.max(0,j-1)], q=K[Math.min(n-1,j+1)], d=q.u-p.u||1;
    return typeof K[j][f]==='number' ? (q[f]-p[f])/d : K[j][f].map((_,x)=>(q[f][x]-p[f][x])/d); };
  const ma=tan(i), mb=tan(i+1), h00=2*t3-3*t2+1, h10=t3-2*t2+t, h01=-2*t3+3*t2, h11=t3-t2;
  if(typeof a[f]==='number') return h00*a[f]+h10*h*ma+h01*b[f]+h11*h*mb;
  return a[f].map((_,x)=>h00*a[f][x]+h10*h*ma[x]+h01*b[f][x]+h11*h*mb[x]);
}
// fase del gesto per questo giocatore: 0..1 fino al rilascio, poi 1..2 nella chiusura
const fasi=new WeakMap();
export function faseSchiena(p,a,tempo){
  let m=fasi.get(p); if(!m){ m={ act:null, s0:0, s:0, t:-9 }; fasi.set(p,m); }
  if(a){
    // dopo TIRO tenuto (gesto senza carica: il braccio è già alzato dalla tenuta e dalle finte) la frusta parte dalla posa caricata;
    // il tocco breve e il computer partono dalla palla presa (o da dove era arrivata una carica appena interrotta)
    if(m.act!==a){ m.act=a; m.s0=a.wind<0.02?Math.max(SCHIENA_VISTA.carica,m.s):tempo-m.t<0.12?m.s:0; }
    const tot=Math.max(0.05,a.wind+a.frusta), s=m.s0+(1-m.s0)*clamp(a.t/tot);
    m.s=Math.min(s,1); m.t=tempo;
    return a.t<tot?m.s:1+clamp((a.t-tot)/(a.recupero??0.36));
  }
  m.act=null; m.s=SCHIENA_VISTA.carica*ease(clamp((p.chargeT||0)/0.5)); m.t=tempo;
  return m.s;
}
// posa disegnata del braccio che tira (destro: il mancino la riceve specchiata da pose.js). off = mano rispetto alla spalla girata,
// hint = verso del gomito, n = palmo (sistema del giocatore); twist = giro del busto; flex = piega del polso; avanti = busto in avanti
export function posaSchiena(kind,th,u){
  const K=chiavi(kind,th), g=hermite(K,u,'giro');
  return { twist:g, off:dalBusto(hermite(K,u,'mano'),g), hint:dalBusto(norma(hermite(K,u,'gomito')),g),
    pron:hermite(K,u,'pron'), flex:hermite(K,u,'polso'), avanti:hermite(K,u,'avanti'), testa:hermite(K,u,'testa'), libero:K[0].libero?hermite(K,u,'libero'):null, u };
}
// palmo anatomico (sistema del destro): dal gomito dell'IK, il palmo supinato guarda l'interno del gomito; la pronazione lo ruota
// attorno all'avambraccio (negativa per il destro, come in corpo.js). Così corpo.js non deve mai ruotare l'avambraccio oltre il
// suo limite e non può saltare da un estremo all'altro.
export function palmoDaGomito(S,E,H,pron){
  const su=norma([E[0]-S[0],E[1]-S[1],E[2]-S[2]]), giu=norma([H[0]-E[0],H[1]-E[1],H[2]-E[2]]);
  const d=su[0]*giu[0]+su[1]*giu[1]+su[2]*giu[2], n0=norma([-(su[0]-giu[0]*d),-(su[1]-giu[1]*d),-(su[2]-giu[2]*d)]);
  const c=Math.cos(pron), s=Math.sin(pron), x=[giu[1]*n0[2]-giu[2]*n0[1],giu[2]*n0[0]-giu[0]*n0[2],giu[0]*n0[1]-giu[1]*n0[0]];
  return norma([n0[0]*c+x[0]*s, n0[1]*c+x[1]*s, n0[2]*c+x[2]*s]);
}
